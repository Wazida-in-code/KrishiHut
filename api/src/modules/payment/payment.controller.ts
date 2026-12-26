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

const success = async (req: Request, res: Response) => {
  console.log("success on server", req.body);
  const tranId = req.body?.tran_id;
  const valId = req.body?.val_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : "";

  try {
    const ok = await paymentService.validateAndConfirmSuccess(String(tranId), String(valId ?? ""));
    if (ok) {
      return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/success${q}`);
    }
  } catch (error) {
    console.error("Payment success validation failed:", error);
  }

  return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/fail${q}`);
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

export default {
  getAllPayments,
  init,
  success,
  fail,
  cancel,
};
