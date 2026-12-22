import { Router } from "express";
import usersController from "./users.controller.ts";
import { requireAdmin, requireAuth } from "../../middleware/auth.ts";

export const usersRouter = Router();

// Admin-only: list registered users (docs/06 GET /api/admin/users).
usersRouter.get("/", requireAuth, requireAdmin, usersController.getAllUsers);
