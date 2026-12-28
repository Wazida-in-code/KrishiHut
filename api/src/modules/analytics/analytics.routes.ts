import { Router } from "express";
import analyticsController from "./analytics.controller.ts";
import { verifyAdmin } from "../../middleware/auth.ts";

export const analyticsRouter = Router();

// Admin-only: dashboard overview analytics.
analyticsRouter.get("/", verifyAdmin, analyticsController.getOverview);
