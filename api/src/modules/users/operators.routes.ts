import { Router } from "express";
import usersController from "./users.controller.ts";
import { requireAdmin, requireAuth } from "../../middleware/auth.ts";

export const operatorsRouter = Router();

// Admin-only: approve or reject an operator (docs/06 PATCH /api/admin/operators/:id/verify).
operatorsRouter.patch(
  "/:id/verify",
  requireAuth,
  requireAdmin,
  usersController.verifyOperatorStatus,
);
