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

// Browser redirect only in deployed/public setups (docs/06 §7.2, docs/07 PR-05).
// Localhost fallback: SSLCommerz IPN cannot reach localhost, so for local testing we run the
// same validated confirmation flow here too. IPN remains the authoritative path and is not removed.
const success = async (req: Request, res: Response) => {
  const payload = (req.body ?? {}) as Record<string, unknown>;
  const tranId = payload?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : "";

  const serverHost = process.env.SERVER_HOST_URL || "http://localhost:5000";
  const isLocalHost = serverHost.includes("localhost") || serverHost.includes("127.0.0.1");
  if (isLocalHost) {
    try {
      const result = await paymentService.processIpn(payload);
      const ok = result.status >= 200 && result.status < 300 && result.body.success;
      const target = ok ? "success" : "fail";
      return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/${target}${q}`);
    } catch (error) {
      console.error("Local payment success validation failed:", error);
      return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/fail${q}`);
    }
  }

  return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/success${q}`);
};

const fail = async (req: Request, res: Response) => {
  console.log("fail on server", req.body);
  const payload = (req.body ?? {}) as Record<string, unknown>;
  const tranId = payload?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : "";

  const serverHost = process.env.SERVER_HOST_URL || "http://localhost:5000";
  const isLocalHost = serverHost.includes("localhost") || serverHost.includes("127.0.0.1");
  if (isLocalHost) {
    try {
      // Reuse the same validation/recording logic for local testing (IPN still exists).
      await paymentService.processIpn({ ...payload, status: payload.status || "FAILED" });
    } catch (error) {
      console.error("Local payment fail handling error:", error);
    }
  }

  return res.redirect(`${process.env.CLIENT_HOST_URL || "http://localhost:3000"}/payment/fail${q}`);
};

const cancel = async (req: Request, res: Response) => {
  console.log("cancel on server", req.body);
  const payload = (req.body ?? {}) as Record<string, unknown>;
  const tranId = payload?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : "";

  const serverHost = process.env.SERVER_HOST_URL || "http://localhost:5000";
  const isLocalHost = serverHost.includes("localhost") || serverHost.includes("127.0.0.1");
  if (isLocalHost) {
    try {
      // Reuse the same validation/recording logic for local testing (IPN still exists).
      await paymentService.processIpn({ ...payload, status: payload.status || "CANCELLED" });
    } catch (error) {
      console.error("Local payment cancel handling error:", error);
    }
  }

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
