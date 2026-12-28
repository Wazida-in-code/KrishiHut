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
  } catch (error) {
    console.error("Loading payments failed:", error);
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
  } catch (error) {
    console.error("Payment init failed:", error);
    return res.status(500).json({ success: false, message: "Payment initiation failed." });
  }
};

// Browser redirect only (docs/06 §7.2): never validates or writes payment state.
const success = async (req: Request, res: Response) => {
  const payload = (req.body ?? {}) as Record<string, unknown>;
  const tranId = payload?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : "";
  return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/success${q}`);
};

const fail = async (req: Request, res: Response) => {
  const payload = (req.body ?? {}) as Record<string, unknown>;
  const tranId = payload?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : "";
  return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/fail${q}`);
};

const cancel = async (req: Request, res: Response) => {
  const payload = (req.body ?? {}) as Record<string, unknown>;
  const tranId = payload?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : "";
  return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/cancel${q}`);
};

// Authoritative server-to-server IPN callback: validates, confirms, and deducts stock once (docs/06 §7.1).
const ipn = async (req: Request, res: Response) => {
  try {
    const result = await paymentService.processIpn((req.body ?? {}) as Record<string, unknown>);
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("IPN processing failed:", error);
    return res.status(500).json({ success: false, message: "IPN processing failed." });
  }
};

export default {
  getMyPayments,
  init,
  success,
  fail,
  cancel,
  ipn,
};
