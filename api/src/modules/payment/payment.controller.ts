import type { Request, Response } from "express";
import paymentService from "./payment.service.ts";

const getAllPayments = async (req: Request, res: Response) => {
  const payments = await paymentService.loadAllPayments();
  res.send({
    data: payments,
  });
};

const init = async (req: Request, res: Response) => {
  try {
    const result = await paymentService.initPayment((req.body ?? {}) as Record<string, unknown>);
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Payment init failed:", error);
    return res.status(500).json({ success: false, message: "Payment initiation failed." });
  }
};

// Browser redirect only — never writes payment state (docs/06 §7.2, docs/07 PR-05).
const success = async (req: Request, res: Response) => {
  const tranId = req.body?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : "";
  return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/success${q}`);
};

const fail = async (req: Request, res: Response) => {
  console.log("fail on server", req.body);
  const tranId = req.body?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : "";
  return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/fail${q}`);
};

const cancel = async (req: Request, res: Response) => {
  console.log("cancel on server", req.body);
  const tranId = req.body?.tran_id;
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
  getAllPayments,
  init,
  success,
  fail,
  cancel,
  ipn,
};
