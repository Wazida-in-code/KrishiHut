import type { Request, Response } from "express";
import type { AuthRequest } from "../../middleware/auth.ts";
import paymentService from "./payment.service.ts";

// Buyer-scoped payment history (requireAuth + buyer role + own records only).
const getMyPayments = async (req: AuthRequest, res: Response) => {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }
  if (user.role !== "user") {
    return res.status(403).json({ success: false, message: "Buyer access required." });
  }

  try {
    const items = await paymentService.loadBuyerPayments(user.email);
    return res.status(200).json({ success: true, message: "Payments loaded.", data: { items } });
  } catch {
    console.error("Loading payments failed.");
    return res.status(500).json({ success: false, message: "Could not load payments." });
  }
};

const init = async (req: AuthRequest, res: Response) => {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }
  if (user.role !== "user") {
    return res.status(403).json({ success: false, message: "Buyer access required." });
  }

  try {
    const result = await paymentService.initPayment((req.body ?? {}) as Record<string, unknown>, user);
    return res.status(result.status).json(result.body);
  } catch {
    console.error("Payment init failed.");
    return res.status(500).json({ success: false, message: "Payment initiation failed." });
  }
};

const sandboxComplete = async (req: AuthRequest, res: Response) => {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }
  if (user.role !== "user") {
    return res.status(403).json({ success: false, message: "Buyer access required." });
  }

  try {
    const result = await paymentService.completeSandboxPayment(
      (req.body ?? {}) as Record<string, unknown>,
      user
    );
    return res.status(result.status).json(result.body);
  } catch {
    console.error("Sandbox payment completion failed.");
    return res.status(500).json({ success: false, message: "Payment processing failed." });
  }
};

// SSLCommerz POST callbacks: validate with gateway and update order/payment/stock idempotently, then redirect.
const success = async (req: Request, res: Response) => {
  const payload = (req.body ?? {}) as Record<string, unknown>;
  try {
    const { redirectUrl } = await paymentService.processCallback(payload, "success");
    return res.redirect(redirectUrl);
  } catch {
    console.error("Payment success callback failed.");
    const tranId = payload?.tran_id ? `?tran_id=${encodeURIComponent(String(payload.tran_id))}` : "";
    return res.redirect(`${process.env.CLIENT_HOST_URL || "https://krishihut.vercel.app"}/payment/fail${tranId}`);
  }
};

const fail = async (req: Request, res: Response) => {
  const payload = (req.body ?? {}) as Record<string, unknown>;
  try {
    const { redirectUrl } = await paymentService.processCallback(payload, "fail");
    return res.redirect(redirectUrl);
  } catch {
    console.error("Payment fail callback failed.");
    const tranId = payload?.tran_id ? `?tran_id=${encodeURIComponent(String(payload.tran_id))}` : "";
    return res.redirect(`${process.env.CLIENT_HOST_URL || "https://krishihut.vercel.app"}/payment/fail${tranId}`);
  }
};

const cancel = async (req: Request, res: Response) => {
  const payload = (req.body ?? {}) as Record<string, unknown>;
  try {
    const { redirectUrl } = await paymentService.processCallback(payload, "cancel");
    return res.redirect(redirectUrl);
  } catch {
    console.error("Payment cancel callback failed.");
    const tranId = payload?.tran_id ? `?tran_id=${encodeURIComponent(String(payload.tran_id))}` : "";
    return res.redirect(`${process.env.CLIENT_HOST_URL || "https://krishihut.vercel.app"}/payment/cancel${tranId}`);
  }
};

// Authoritative server-to-server IPN callback: validates, confirms, and deducts stock once (docs/06 §7.1).
const ipn = async (req: Request, res: Response) => {
  try {
    const result = await paymentService.processIpn((req.body ?? {}) as Record<string, unknown>);
    return res.status(result.status).json(result.body);
  } catch {
    console.error("IPN processing failed.");
    return res.status(500).json({ success: false, message: "IPN processing failed." });
  }
};

export default {
  getMyPayments,
  init,
  sandboxComplete,
  success,
  fail,
  cancel,
  ipn,
};
