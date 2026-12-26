import "dotenv/config";
// @ts-expect-error - sslcommerz-lts ships without TypeScript declarations.
import SSLCommerzPayment from "sslcommerz-lts";
import { ObjectId } from "mongodb";
import { batchCollection } from "../batches/batches.model.ts";
import { ordersCollection } from "../orders/orders.model.ts";
import { ensurePaymentIndexes, paymentsCollection, type PaymentStatus } from "./payment.model.ts";

type ServiceResult = {
  status: number;
  body: { success: boolean; message: string; data?: unknown; errors?: string[] };
};

const getSSLCz = () =>
  new SSLCommerzPayment(
    process.env.SSLCOMMERZ_STORE_ID,
    process.env.SSLCOMMERZ_STORE_PASS,
    process.env.SSLCOMMERZ_STORE_IS_LIVE === "true"
  );

const asString = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

const asAmount = (value: unknown): number => {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return NaN;
};

const loadAllPayments = async () => {
  const cursor = paymentsCollection.find();
  const result = await cursor.toArray();
  return result;
};

const initPayment = async (paymentData: Record<string, unknown>) => {
  console.log("Payment init data:", paymentData);

  const orderId = typeof paymentData?.orderId === "string" ? paymentData.orderId : "";
  if (!ObjectId.isValid(orderId)) {
    return { status: 400, body: { success: false, message: "A valid orderId is required." } };
  }

  const order = await ordersCollection.findOne({ _id: new ObjectId(orderId) });
  if (!order) {
    return { status: 404, body: { success: false, message: "Order not found." } };
  }

  const total_amount = Number(order.quantityKg) * Number(order.pricePerKg) + Number(order.deliveryCharge);
  const tran_id = order.tranId; // use stored order tranId so callback can match this order

  console.log("Payment init order:", { orderId: order._id?.toString(), total_amount, tran_id });

  const data = {
    total_amount,
    currency: "BDT",
    tran_id,
    success_url: `${process.env.SERVER_HOST_URL || "http://localhost:5000"}/api/v1/payments/success`,
    fail_url: `${process.env.SERVER_HOST_URL || "http://localhost:5000"}/api/v1/payments/fail`,
    cancel_url: `${process.env.SERVER_HOST_URL || "http://localhost:5000"}/api/v1/payments/cancel`,
    ipn_url: `${process.env.SERVER_HOST_URL || "http://localhost:5000"}/api/v1/payments/ipn`,
    shipping_method: "Courier",
    product_name: String(order.cropName || "Harvest Pre-order"),
    product_category: "Agriculture",
    product_profile: "general",
    cus_name: order.buyerName || "Customer",
    cus_email: order.buyerEmail || "customer@example.com",
    cus_add1: order.deliveryAddress || "Bangladesh",
    cus_add2: order.deliveryDistrict || "Dhaka",
    cus_city: order.deliveryDistrict || "Dhaka",
    cus_state: order.deliveryDistrict || "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: order.buyerPhone || "01711111111",
    cus_fax: order.buyerPhone || "01711111111",
    ship_name: order.buyerName || "Customer",
    ship_add1: order.deliveryAddress || "Bangladesh",
    ship_add2: order.deliveryDistrict || "Dhaka",
    ship_city: order.deliveryDistrict || "Dhaka",
    ship_state: order.deliveryDistrict || "Dhaka",
    ship_postcode: "1000",
    ship_country: "Bangladesh",
  };

  const apiResponse = await getSSLCz().init(data);
  const GatewayPageURL = apiResponse.GatewayPageURL;
  console.log("Redirecting to: ", GatewayPageURL);
  return { status: 200, body: { success: true, url: GatewayPageURL } };
};

const isValidStatus = (status: string): status is "VALID" | "VALIDATED" => {
  return status === "VALID" || status === "VALIDATED";
};

/**
 * IPN is the only authoritative path that confirms payment and deducts stock (docs/06 §7.1, docs/07 PR-05..PR-12).
 * Validates amount, currency (BDT), and transaction ID against the stored order, then applies the result once.
 */
const processIpn = async (payload: Record<string, unknown>): Promise<ServiceResult> => {
  await ensurePaymentIndexes();

  const tranId = asString(payload.tran_id);
  const valId = asString(payload.val_id);
  const currency = asString(payload.currency).toUpperCase();
  const amount = asAmount(payload.amount);
  const gatewayStatus = asString(payload.status).toUpperCase();
  const cardType = asString(payload.card_type) || undefined;

  if (!tranId) {
    return { status: 400, body: { success: false, message: "Invalid IPN payload.", errors: ["tran_id is required."] } };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { status: 400, body: { success: false, message: "Invalid IPN payload.", errors: ["A valid amount is required."] } };
  }
  if (currency !== "BDT") {
    return { status: 400, body: { success: false, message: "Invalid IPN payload.", errors: ["Currency must be BDT."] } };
  }

  const order = await ordersCollection.findOne({ tranId });
  if (!order) {
    return { status: 404, body: { success: false, message: "Order not found for this transaction." } };
  }

  // Idempotency: already-processed IPN is acknowledged with no changes (docs/07 PR-07, SK-06).
  const existingPayment = await paymentsCollection.findOne({ tranId });
  if (existingPayment?.status === "VALID") {
    // Repair order flags if a previous attempt recorded payment but missed the order update.
    if (!(order.paymentStatus === "paid" && order.status === "confirmed")) {
      await ordersCollection.updateOne(
        { _id: order._id },
        { $set: { paymentStatus: "paid", status: "confirmed" } }
      );
    }
    return { status: 200, body: { success: true, message: "IPN already processed." } };
  }
  if (order.paymentStatus === "paid" && order.status === "confirmed") {
    return { status: 200, body: { success: true, message: "IPN already processed." } };
  }

  // Amount and transaction must match the stored order (docs/07 PR-06).
  const orderTotal = Number(order.totalAmount);
  if (!Number.isFinite(orderTotal) || Math.abs(orderTotal - amount) > 0.01) {
    return {
      status: 400,
      body: { success: false, message: "Payment validation failed.", errors: ["Amount does not match the order total."] },
    };
  }

  // Non-success gateway statuses are recorded as failed/cancelled (no stock deduction).
  if (gatewayStatus === "FAILED" || gatewayStatus === "CANCELLED") {
    return applyFailedOrCancelled(order._id as ObjectId, order, tranId, valId, amount, cardType, gatewayStatus);
  }

  if (!valId) {
    return { status: 400, body: { success: false, message: "Invalid IPN payload.", errors: ["val_id is required for validation."] } };
  }

  // Server-side validation with SSLCommerz (docs/07 PR-06).
  let validationRes: Record<string, unknown>;
  try {
    validationRes = (await getSSLCz().validate({ val_id: valId })) as Record<string, unknown>;
  } catch (error) {
    console.error("SSLCommerz validation request failed:", error);
    return { status: 502, body: { success: false, message: "Payment gateway validation failed." } };
  }

  const validatedStatus = asString(validationRes.status).toUpperCase();
  const validatedTranId = asString(validationRes.tran_id);
  const validatedCurrency = asString(validationRes.currency).toUpperCase();
  const validatedAmount = asAmount(validationRes.amount ?? validationRes.currency_amount);

  if (!isValidStatus(validatedStatus)) {
    return applyFailedOrCancelled(order._id as ObjectId, order, tranId, valId, amount, cardType, gatewayStatus || validatedStatus);
  }

  // Re-check the validated payload against the stored order (defense in depth).
  if (validatedTranId && validatedTranId !== tranId) {
    return { status: 400, body: { success: false, message: "Payment validation failed.", errors: ["Transaction ID mismatch."] } };
  }
  if (validatedCurrency && validatedCurrency !== "BDT") {
    return { status: 400, body: { success: false, message: "Payment validation failed.", errors: ["Currency mismatch."] } };
  }
  if (Number.isFinite(validatedAmount) && Math.abs(validatedAmount - orderTotal) > 0.01) {
    return { status: 400, body: { success: false, message: "Payment validation failed.", errors: ["Validated amount mismatch."] } };
  }

  // Atomic stock deduction — only after successful validation (docs/07 SK-01..SK-04).
  const stockResult = await batchCollection.findOneAndUpdate(
    { _id: order.batchId, status: "open", availableKg: { $gte: Number(order.quantityKg) } },
    { $inc: { availableKg: -Number(order.quantityKg) } },
    { returnDocument: "after" }
  );

  if (!stockResult) {
    // No match: sold out or batch not open — do not confirm payment (docs/07 SK-04).
    await recordPayment({
      orderId: order._id as ObjectId,
      batchId: order.batchId as ObjectId,
      tranId,
      valId,
      amount,
      status: "FAILED",
      cardType,
      buyerEmail: order.buyerEmail,
      operatorEmail: order.operatorEmail,
      cropName: String(order.cropName ?? ""),
    });
    await ordersCollection.updateOne(
      { _id: order._id, paymentStatus: { $ne: "paid" } },
      { $set: { status: "failed", paymentStatus: "unpaid" } }
    );
    return {
      status: 409,
      body: { success: false, message: "Payment could not be confirmed because the batch is no longer available." },
    };
  }

  try {
    await recordPayment({
      orderId: order._id as ObjectId,
      batchId: order.batchId as ObjectId,
      tranId,
      valId,
      amount,
      status: "VALID",
      cardType,
      buyerEmail: order.buyerEmail,
      operatorEmail: order.operatorEmail,
      cropName: String(order.cropName ?? ""),
    });
  } catch (error) {
    // Unique tranId guard: a concurrent duplicate insert means it's already processed.
    if (isDuplicateKeyError(error)) {
      return { status: 200, body: { success: true, message: "IPN already processed." } };
    }
    throw error;
  }

  await ordersCollection.updateOne(
    { _id: order._id },
    { $set: { paymentStatus: "paid", status: "confirmed" } }
  );

  return { status: 200, body: { success: true, message: "IPN processed" } };
};

async function applyFailedOrCancelled(
  orderObjectId: ObjectId,
  order: { _id?: ObjectId; batchId: ObjectId; buyerEmail: string; operatorEmail: string; cropName: unknown; paymentStatus: string },
  tranId: string,
  valId: string,
  amount: number,
  cardType: string | undefined,
  gatewayStatus: string
): Promise<ServiceResult> {
  const status: PaymentStatus = gatewayStatus === "CANCELLED" ? "CANCELLED" : "FAILED";

  await recordPayment({
    orderId: orderObjectId,
    batchId: order.batchId as ObjectId,
    tranId,
    valId: valId || undefined,
    amount,
    status,
    cardType,
    buyerEmail: order.buyerEmail,
    operatorEmail: order.operatorEmail,
    cropName: String(order.cropName ?? ""),
  });

  // Never overwrite a paid/confirmed order; failed/cancelled keeps paymentStatus unpaid (docs/07 PR-09).
  await ordersCollection.updateOne(
    { _id: orderObjectId, paymentStatus: { $ne: "paid" } },
    { $set: { status: "failed", paymentStatus: "unpaid" } }
  );

  return { status: 200, body: { success: true, message: "IPN processed" } };
}

async function recordPayment(data: {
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
}): Promise<void> {
  await ensurePaymentIndexes();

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
        buyerEmail: data.buyerEmail,
        operatorEmail: data.operatorEmail,
        cropName: data.cropName,
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  );
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
}

export default {
  loadAllPayments,
  initPayment,
  processIpn,
};
