import { Router } from "express";
import usersController from "./users.controller.ts";
import { requireAdmin, requireAuth } from "../../middleware/auth.ts";

export const usersRouter = Router();

// Admin-only: list registered users (docs/06 GET /api/admin/users).
usersRouter.get("/", requireAuth, requireAdmin, usersController.getAllUsers);

// Admin-only: change a user's role (docs/06 PATCH /api/admin/users/:id).
usersRouter.patch("/:id", requireAuth, requireAdmin, usersController.changeUserRole);
