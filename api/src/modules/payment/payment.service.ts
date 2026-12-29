import "dotenv/config";
// @ts-expect-error - sslcommerz-lts ships without TypeScript declarations.
import SSLCommerzPayment from "sslcommerz-lts";
import { ObjectId, type ClientSession } from "mongodb";
import { db } from "../../config/db.ts";
import { batchCollection } from "../batches/batches.model.ts";
import { ordersCollection } from "../orders/orders.model.ts";
import { ensurePaymentIndexes, paymentsCollection, type PaymentStatus } from "./payment.model.ts";

type ServiceResult = {
  status: number;
  body: { success: boolean; message: string; data?: unknown; errors?: string[] };
};

type SessionUser = {
  id: string;
  role: string;
  email: string;
  name: string;
  isVerified: boolean;
};

type GatewayResult = {
  status: "VALID" | "VALIDATED" | "FAILED" | "CANCELLED";
  tranId: string;
  currency: string;
  amount: number;
  valId?: string;
  cardType?: string;
};

type PaymentRecord = {
  orderId: ObjectId;
  batchId: ObjectId;
  tranId: string;
  valId?: string;
  amount: number;
  status: PaymentStatus;
  cardType?: string;
  buyerEmail: string;
  operatorEmail: string;
  cropName: string;
};

const ALREADY_RESULT: ServiceResult = { status: 200, body: { success: true, message: "IPN already processed." } };
const OK_RESULT: ServiceResult = { status: 200, body: { success: true, message: "IPN processed" } };
const SANDBOX_METHODS = new Set(["bKash", "Nagad", "Rocket", "VISA", "MASTERCARD"]);

const isLocalhostUrl = (url: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);

const getServerBaseUrl = (): string => {
  const envUrl = asString(process.env.SERVER_HOST_URL);
  if (envUrl && !(process.env.VERCEL === "1" && isLocalhostUrl(envUrl))) {
    return envUrl.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`.replace(/\/+$/, "");
  }
  return "http://localhost:5000";
};

const getClientBaseUrl = (): string => {
  const envUrl = asString(process.env.CLIENT_HOST_URL) || asString(process.env.FRONTEND_ORIGIN);
  if (envUrl && !(process.env.VERCEL === "1" && isLocalhostUrl(envUrl))) {
    return envUrl.replace(/\/+$/, "");
  }
  if (process.env.VERCEL === "1") {
    return "https://krishihut.vercel.app";
  }
  return "http://localhost:3000";
};

const buildPaymentRedirectPath = (
  page: "success" | "fail" | "cancel",
  tranId?: string,
  batchId?: string
): string => {
  const params = new URLSearchParams();
  if (tranId) params.set("tran_id", tranId);
  if (batchId) params.set("batch_id", batchId);
  const query = params.toString();
  return `/payment/${page}${query ? `?${query}` : ""}`;
};

const getSSLCz = () =>
  new SSLCommerzPayment(
    process.env.SSLCOMMERZ_STORE_ID,
    process.env.SSLCOMMERZ_STORE_PASS,
    process.env.SSLCOMMERZ_STORE_IS_LIVE === "true"
  );

const asString = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const normalizeEmail = (value: unknown): string => asString(value).toLowerCase();

const asAmount = (value: unknown): number => {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return NaN;
};

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const isValidStatus = (status: string): status is "VALID" | "VALIDATED" => {
  return status === "VALID" || status === "VALIDATED";
};

// Buyers only see their own payment records (safe fields only).
const loadBuyerPayments = async (email: string) => {
  const buyerEmail = normalizeEmail(email);
  if (!buyerEmail) return [];

  return paymentsCollection
    .find(
      { buyerEmail },
      {
        projection: {
          orderId: 1,
          batchId: 1,
          tranId: 1,
          amount: 1,
          currency: 1,
          status: 1,
          cardType: 1,
          cropName: 1,
          createdAt: 1,
        },
      }
    )
    .sort({ createdAt: -1 })
    .toArray();
};

const initPayment = async (paymentData: Record<string, unknown>, user: SessionUser) => {
  if (user.role !== "user") {
    return { status: 403, body: { success: false, message: "Buyer access required." } };
  }

  const orderId = typeof paymentData?.orderId === "string" ? paymentData.orderId : "";
  if (!ObjectId.isValid(orderId)) {
    return { status: 400, body: { success: false, message: "A valid orderId is required." } };
  }

  const order = await ordersCollection.findOne({ _id: new ObjectId(orderId) });
  if (!order) {
    return { status: 404, body: { success: false, message: "Order not found." } };
  }

  // Ownership comes from the BetterAuth session, never from the request body.
  if (normalizeEmail(order.buyerEmail) !== normalizeEmail(user.email)) {
    return { status: 403, body: { success: false, message: "You do not have access to this order." } };
  }

  if (
    order.paymentStatus === "paid" ||
    ["confirmed", "dispatched", "delivered", "cancelled"].includes(String(order.status))
  ) {
    return { status: 409, body: { success: false, message: "Payment is not available for this order." } };
  }

  const batch = await batchCollection.findOne({ _id: order.batchId });
  const harvestDate = batch?.harvestDate ? new Date(String(batch.harvestDate)) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (harvestDate && !Number.isNaN(harvestDate.getTime()) && harvestDate < today) {
    return { status: 409, body: { success: false, message: "The harvest date for this batch has passed." } };
  }

  const total_amount = Number(order.totalAmount);
  if (!Number.isFinite(total_amount) || total_amount <= 0) {
    return { status: 400, body: { success: false, message: "Order total is invalid." } };
  }

  const serverBaseUrl = getServerBaseUrl();
  const clientBaseUrl = getClientBaseUrl();

  // Keep SSLCommerz callback URLs pointed at the deployed server (never localhost in production).
  const _callbackUrls = {
    success_url: `${serverBaseUrl}/api/v1/payments/success`,
    fail_url: `${serverBaseUrl}/api/v1/payments/fail`,
    cancel_url: `${serverBaseUrl}/api/v1/payments/cancel`,
    ipn_url: `${serverBaseUrl}/api/v1/payments/ipn`,
  };
  void _callbackUrls;

  // Simulated SSLCommerz sandbox checkout page for this demo.
  const checkoutUrl = `${clientBaseUrl}/payment/checkout?orderId=${encodeURIComponent(String(order._id))}`;
  return { status: 200, body: { success: true, url: checkoutUrl } };
};

/**
 * Completes a simulated sandbox checkout action for the logged-in buyer.
 * Amount, tranId, and ownership always come from the stored order in MongoDB.
 */
const completeSandboxPayment = async (
  payload: Record<string, unknown>,
  user: SessionUser
): Promise<ServiceResult> => {
  if (user.role !== "user") {
    return { status: 403, body: { success: false, message: "Buyer access required." } };
  }

  const orderId = asString(payload.orderId);
  const outcome = asString(payload.outcome).toUpperCase();
  const rawMethod = asString(payload.method) || "bKash";

  if (!ObjectId.isValid(orderId)) {
    return { status: 400, body: { success: false, message: "A valid orderId is required." } };
  }
  if (outcome !== "VALID" && outcome !== "FAILED" && outcome !== "CANCELLED") {
    return { status: 400, body: { success: false, message: "Invalid payment outcome." } };
  }
  if (!SANDBOX_METHODS.has(rawMethod)) {
    return { status: 400, body: { success: false, message: "Invalid payment method." } };
  }

  const order = await ordersCollection.findOne({ _id: new ObjectId(orderId) });
  if (!order) {
    return { status: 404, body: { success: false, message: "Order not found." } };
  }
  if (normalizeEmail(order.buyerEmail) !== normalizeEmail(user.email)) {
    return { status: 403, body: { success: false, message: "You do not have access to this order." } };
  }

  const tranId = asString(order.tranId);
  const batchIdStr = order.batchId ? String(order.batchId) : undefined;

  // Idempotent guard: already paid/confirmed redirects cleanly without double-charging or deducting stock twice.
  if (order.paymentStatus === "paid" && order.status === "confirmed") {
    return {
      status: 200,
      body: {
        success: true,
        message: "Payment already completed.",
        data: {
          redirectUrl: buildPaymentRedirectPath("success", tranId, batchIdStr),
          tranId,
          batchId: batchIdStr,
        },
      },
    };
  }
  if (["dispatched", "delivered", "cancelled"].includes(String(order.status))) {
    return { status: 409, body: { success: false, message: "Payment is not available for this order." } };
  }

  const orderTotal = Number(order.totalAmount);
  if (!Number.isFinite(orderTotal) || orderTotal <= 0) {
    return { status: 400, body: { success: false, message: "Order total is invalid." } };
  }

  if (outcome === "VALID") {
    const batch = await batchCollection.findOne({ _id: order.batchId });
    const harvestDate = batch?.harvestDate ? new Date(String(batch.harvestDate)) : null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (harvestDate && !Number.isNaN(harvestDate.getTime()) && harvestDate < today) {
      return { status: 409, body: { success: false, message: "The harvest date for this batch has passed." } };
    }
  }

  const paymentForOrder: Omit<PaymentRecord, "status"> = {
    orderId: order._id as ObjectId,
    batchId: order.batchId as ObjectId,
    tranId,
    valId: `SIM-${Date.now()}-${tranId}`,
    amount: orderTotal,
    cardType: rawMethod,
    buyerEmail: order.buyerEmail,
    operatorEmail: order.operatorEmail,
    cropName: String(order.cropName ?? ""),
  };

  if (outcome === "FAILED" || outcome === "CANCELLED") {
    await applyFailedOrCancelled(order._id as ObjectId, paymentForOrder, outcome);
    const page = outcome === "FAILED" ? "fail" : "cancel";
    return {
      status: 200,
      body: {
        success: true,
        message: outcome === "FAILED" ? "Payment marked as failed." : "Payment cancelled.",
        data: {
          redirectUrl: buildPaymentRedirectPath(page, tranId, batchIdStr),
          tranId,
          batchId: batchIdStr,
        },
      },
    };
  }

  const result = await completeValidPayment(order, paymentForOrder);
  return {
    status: result.status,
    body: {
      success: result.body.success,
      message: result.body.message,
      data: {
        ...(asRecord(result.body.data) ?? {}),
        redirectUrl: buildPaymentRedirectPath("success", tranId, batchIdStr),
        tranId,
        batchId: batchIdStr,
      },
    },
  };
};

/**
 * Handles SSLCommerz POST callbacks (/success, /fail, /cancel):
 * validates with SSLCommerz and updates orders/payments/stock using the
 * same idempotent server-side helpers as /ipn, then returns the client redirect URL.
 */
const processCallback = async (
  payload: Record<string, unknown>,
  callbackType: "success" | "fail" | "cancel"
): Promise<{ redirectUrl: string }> => {
  const clientBaseUrl = getClientBaseUrl();
  const tranId = asString(payload.tran_id);
  const order = tranId ? await ordersCollection.findOne({ tranId }) : null;
  const batchIdStr = order?.batchId ? String(order.batchId) : undefined;

  if (callbackType === "success") {
    const result = await processIpn(payload);
    const page = result.status === 200 ? "success" : "fail";
    return { redirectUrl: `${clientBaseUrl}${buildPaymentRedirectPath(page, tranId || undefined, batchIdStr)}` };
  }

  if (order && order.paymentStatus === "unpaid" && ["pending", "failed"].includes(String(order.status))) {
    const orderTotal = Number(order.totalAmount);
    if (Number.isFinite(orderTotal) && orderTotal > 0) {
      const paymentForOrder: Omit<PaymentRecord, "status"> = {
        orderId: order._id as ObjectId,
        batchId: order.batchId as ObjectId,
        tranId,
        valId: asString(payload.val_id) || undefined,
        amount: orderTotal,
        cardType: asString(payload.card_type) || undefined,
        buyerEmail: order.buyerEmail,
        operatorEmail: order.operatorEmail,
        cropName: String(order.cropName ?? ""),
      };
      await applyFailedOrCancelled(
        order._id as ObjectId,
        paymentForOrder,
        callbackType === "fail" ? "FAILED" : "CANCELLED"
      );
    }
  }

  return { redirectUrl: `${clientBaseUrl}${buildPaymentRedirectPath(callbackType, tranId || undefined, batchIdStr)}` };
};

/** Accepts both flat gateway responses and `{ status: "SUCCESS", data: { ... } }` query envelopes. */
const parseGatewayResult = (response: unknown, source: "validate" | "query"): GatewayResult | null => {
  const res = asRecord(response);
  if (!res || response instanceof Error) return null;

  const inner = asRecord(res.data) ?? res;
  let status = asString(inner.status ?? inner.payment_status ?? inner.trans_status).toUpperCase();
  if (source === "query" && status === "SUCCESS") {
    status = asString(inner.payment_status ?? inner.trans_status ?? inner.status).toUpperCase();
  }
  // Validation API is only for successful transactions; failed/cancelled must be confirmed by query API.
  if (source === "validate" && !isValidStatus(status)) return null;

  const tranId = asString(inner.tran_id ?? res.tran_id);
  const currency = asString(inner.currency ?? res.currency).toUpperCase();
  const amount = asAmount(inner.amount ?? inner.currency_amount ?? res.amount ?? res.currency_amount);

  if (!tranId || !currency || !Number.isFinite(amount)) return null;
  if (!["VALID", "VALIDATED", "FAILED", "CANCELLED"].includes(status)) return null;

  return {
    status: status as GatewayResult["status"],
    tranId,
    currency,
    amount,
    valId: asString(inner.val_id ?? res.val_id) || undefined,
    cardType: asString(inner.card_type ?? res.card_type) || undefined,
  };
};

/** Fetches the authoritative transaction status from SSLCommerz; never trusts the incoming IPN status. */
const fetchGatewayResult = async (
  tranId: string,
  valId: string,
  cardType: string | undefined
): Promise<GatewayResult | null> => {
  try {
    // Prefer validation API when val_id exists; fall back to transaction query for non-validated/failed/cancelled cases.
    if (valId) {
      const response = await getSSLCz().validate({ val_id: valId });
      const result = parseGatewayResult(response, "validate");
      if (result) return { ...result, valId, cardType: result.cardType ?? cardType };
    }

    const response = await getSSLCz().transactionQueryByTransactionId({ tran_id: tranId });
    const result = parseGatewayResult(response, "query");
    return result ? { ...result, valId: result.valId ?? valId, cardType: result.cardType ?? cardType } : null;
  } catch {
    console.error("SSLCommerz gateway verification failed.");
    return null;
  }
};

/**
 * IPN is the only authoritative path that confirms payment and deducts stock (docs/06 §7.1, docs/07 PR-05..PR-12).
 * Every IPN is checked against SSLCommerz, then matched against the stored order.
 */
const processIpn = async (payload: Record<string, unknown>): Promise<ServiceResult> => {
  await ensurePaymentIndexes();

  const tranId = asString(payload.tran_id);
  const valId = asString(payload.val_id);
  const currency = asString(payload.currency).toUpperCase();
  const amount = asAmount(payload.amount);
  const cardType = asString(payload.card_type) || undefined;

  if (!tranId) {
    console.warn("IPN rejected: missing tran_id.");
    return { status: 400, body: { success: false, message: "Invalid IPN payload.", errors: ["tran_id is required."] } };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    console.warn("IPN rejected: invalid amount.");
    return { status: 400, body: { success: false, message: "Invalid IPN payload.", errors: ["A valid amount is required."] } };
  }
  if (currency !== "BDT") {
    console.warn("IPN rejected: invalid currency.");
    return { status: 400, body: { success: false, message: "Invalid IPN payload.", errors: ["Currency must be BDT."] } };
  }

  const order = await ordersCollection.findOne({ tranId });
  if (!order) {
    console.warn("IPN rejected: order not found for transaction.");
    return { status: 404, body: { success: false, message: "Order not found for this transaction." } };
  }

  const orderTotal = Number(order.totalAmount);
  if (!Number.isFinite(orderTotal) || orderTotal <= 0 || Math.abs(orderTotal - amount) > 0.01) {
    console.warn("IPN rejected: amount mismatch.");
    return {
      status: 400,
      body: { success: false, message: "Payment validation failed.", errors: ["Amount does not match the order total."] },
    };
  }

  // Authoritative gateway check (server-side). Never trust incoming IPN status fields.
  const gateway = await fetchGatewayResult(tranId, valId, cardType);
  if (!gateway) {
    console.warn("IPN verification failed: gateway could not confirm transaction.");
    return { status: 502, body: { success: false, message: "Payment gateway validation failed." } };
  }
  if (gateway.tranId !== tranId || gateway.currency !== "BDT" || Math.abs(gateway.amount - orderTotal) > 0.01) {
    console.warn("IPN rejected: gateway transaction did not match order.");
    return {
      status: 400,
      body: { success: false, message: "Payment validation failed.", errors: ["Gateway transaction does not match the order."] },
    };
  }

  const paymentForOrder: Omit<PaymentRecord, "status"> = {
    orderId: order._id as ObjectId,
    batchId: order.batchId as ObjectId,
    tranId,
    valId: gateway.valId,
    amount: orderTotal,
    cardType: gateway.cardType,
    buyerEmail: order.buyerEmail,
    operatorEmail: order.operatorEmail,
    cropName: String(order.cropName ?? ""),
  };

  // Idempotency: already-processed IPN is acknowledged with no changes (docs/07 PR-07, SK-06).
  const existingPayment = await paymentsCollection.findOne({ tranId });
  if (existingPayment?.status === "VALID") {
    if (!(order.paymentStatus === "paid" && order.status === "confirmed")) {
      await ordersCollection.updateOne(
        { _id: order._id, paymentStatus: { $ne: "paid" } },
        { $set: { paymentStatus: "paid", status: "confirmed" } }
      );
    }
    return ALREADY_RESULT;
  }
  if (order.paymentStatus === "paid" && order.status === "confirmed") {
    // Recovery: order was confirmed but the payment record is missing.
    await recordPaymentSafely({ ...paymentForOrder, status: "VALID" });
    return ALREADY_RESULT;
  }

  if (gateway.status === "FAILED" || gateway.status === "CANCELLED") {
    return applyFailedOrCancelled(order._id as ObjectId, paymentForOrder, gateway.status);
  }
  if (!isValidStatus(gateway.status)) {
    return { status: 400, body: { success: false, message: "Payment validation failed." } };
  }

  return completeValidPayment(order, paymentForOrder);
};

/** MongoDB Atlas transaction: claim order + deduct stock + save VALID payment together. */
const completeValidPayment = async (
  order: { _id?: ObjectId; batchId: ObjectId; quantityKg: number },
  paymentForOrder: Omit<PaymentRecord, "status">
): Promise<ServiceResult> => {
  const session = db.client.startSession();
  const state: { outcome: "ok" | "already" | "stock_unavailable" } = { outcome: "already" };

  try {
    await session.withTransaction(async () => {
      // Claim the order atomically so duplicate IPNs cannot both deduct stock.
      const claimedOrder = await ordersCollection.findOneAndUpdate(
        { _id: order._id, paymentStatus: "unpaid", status: { $in: ["pending", "failed"] } },
        { $set: { status: "confirmed", paymentStatus: "paid" } },
        { returnDocument: "after", session }
      );
      if (!claimedOrder) {
        state.outcome = "already";
        return;
      }

      // Atomic stock deduction — only after successful validation (docs/07 SK-01..SK-04).
      const stockResult = await batchCollection.findOneAndUpdate(
        { _id: order.batchId, status: "open", availableKg: { $gte: Number(order.quantityKg) } },
        { $inc: { availableKg: -Number(order.quantityKg) } },
        { returnDocument: "after", session }
      );

      if (!stockResult) {
        await ordersCollection.updateOne(
          { _id: order._id },
          { $set: { status: "cancelled", paymentStatus: "refund_pending" } },
          { session }
        );
        await recordPayment({ ...paymentForOrder, status: "VALID" }, session);
        state.outcome = "stock_unavailable";
        return;
      }

      await recordPayment({ ...paymentForOrder, status: "VALID" }, session);
      state.outcome = "ok";
    });

    if (state.outcome === "stock_unavailable") {
      return {
        status: 200,
        body: {
          success: true,
          message:
            "Payment was received, but the batch is sold out. This order is cancelled and marked refund pending.",
          data: { soldOut: true, refundPending: true },
        },
      };
    }
    return state.outcome === "ok" ? OK_RESULT : ALREADY_RESULT;
  } finally {
    await session.endSession();
  }
};

async function applyFailedOrCancelled(
  orderObjectId: ObjectId,
  paymentForOrder: Omit<PaymentRecord, "status">,
  gatewayStatus: "FAILED" | "CANCELLED"
): Promise<ServiceResult> {
  // Claim unpaid order atomically so a delayed failure cannot overwrite a paid order.
  const claimedOrder = await ordersCollection.findOneAndUpdate(
    { _id: orderObjectId, paymentStatus: "unpaid", status: { $in: ["pending", "failed"] } },
    { $set: { status: "failed", paymentStatus: "unpaid" } },
    { returnDocument: "after" }
  );
  if (!claimedOrder) return ALREADY_RESULT;

  const recorded = await recordPaymentSafely({ ...paymentForOrder, status: gatewayStatus });
  return recorded ? OK_RESULT : ALREADY_RESULT;
}

/** Returns false when a VALID payment already exists for this tranId (no changes). */
async function recordPaymentSafely(data: PaymentRecord): Promise<boolean> {
  const existing = await paymentsCollection.findOne({ tranId: data.tranId });
  if (existing?.status === "VALID") return false;
  try {
    await recordPayment(data);
    return true;
  } catch (error) {
    if (isDuplicateKeyError(error)) return false;
    throw error;
  }
}

async function recordPayment(data: PaymentRecord, session?: ClientSession): Promise<void> {
  await ensurePaymentIndexes();

  // Never overwrite an already VALID payment with a later failed/cancelled IPN.
  const existing = await paymentsCollection.findOne({ tranId: data.tranId }, session ? { session } : undefined);
  if (existing?.status === "VALID") return;

  await paymentsCollection.updateOne(
    { tranId: data.tranId },
    {
      $set: {
        orderId: data.orderId,
        batchId: data.batchId,
        tranId: data.tranId,
        valId: data.valId,
        amount: data.amount,
        currency: "BDT",
        status: data.status,
        cardType: data.cardType,
        buyerEmail: normalizeEmail(data.buyerEmail),
        operatorEmail: data.operatorEmail,
        cropName: data.cropName,
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true, session }
  );
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
}

export default {
  loadBuyerPayments,
  initPayment,
  completeSandboxPayment,
  processCallback,
  processIpn,
};
