import { Router } from "express";
import profileController from "./profile.controller.ts";
import { requireAuth } from "../../middleware/auth.ts";

export const profileRouter = Router();

// Logged-in user profile (any role).
profileRouter.get("/", requireAuth, profileController.getProfile);
profileRouter.patch("/", requireAuth, profileController.patchProfile);
