import { Router } from "express";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

paymentRouter.get("/", paymentController.getAllPayments);
paymentRouter.post("/init", paymentController.init);
paymentRouter.post("/success", paymentController.success);
paymentRouter.post("/fail", paymentController.fail);
paymentRouter.post("/cancel", paymentController.cancel);
paymentRouter.post("/ipn", paymentController.ipn);
