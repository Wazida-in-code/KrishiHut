import { Router } from "express";
import analyticsController from "./analytics.controller.ts";
import { requireAdmin, requireAuth } from "../../middleware/auth.ts";

export const analyticsRouter = Router();

// Admin-only: dashboard overview analytics.
analyticsRouter.get("/", requireAuth, requireAdmin, analyticsController.getOverview);
