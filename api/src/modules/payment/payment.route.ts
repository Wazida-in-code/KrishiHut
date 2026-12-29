import { Router } from "express";
import paymentController from "./payment.controller.ts";
import { verifyUser } from "../../middleware/auth.ts";

export const paymentRouter = Router();

// Buyer-scoped payment history: BetterAuth session + buyer role + own records.
paymentRouter.get("/", verifyUser, paymentController.getMyPayments);

// Buyer-initiated gateway session: BetterAuth session + buyer role + own order.
paymentRouter.post("/init", verifyUser, paymentController.init);

// Simulated sandbox checkout completion: buyer JWT + own order + server-side amount/stock transaction.
paymentRouter.post("/sandbox/complete", verifyUser, paymentController.sandboxComplete);

// Gateway/browser callbacks stay independent of user sessions.
paymentRouter.post("/success", paymentController.success);
paymentRouter.post("/fail", paymentController.fail);
paymentRouter.post("/cancel", paymentController.cancel);
paymentRouter.post("/ipn", paymentController.ipn);
