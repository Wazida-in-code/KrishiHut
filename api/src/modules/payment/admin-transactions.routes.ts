import { Router } from "express";
import adminTransactionsController from "./admin-transactions.controller.ts";
import { verifyAdmin } from "../../middleware/auth.ts";

export const adminTransactionsRouter = Router();

adminTransactionsRouter.get("/", verifyAdmin, adminTransactionsController.list);
