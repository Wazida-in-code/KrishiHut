import { Router } from "express";
import profileController from "./profile.controller.ts";
import { verifyToken } from "../../middleware/auth.ts";

export const profileRouter = Router();

// Logged-in user profile (any role).
profileRouter.get("/", verifyToken, profileController.getProfile);
profileRouter.patch("/", verifyToken, profileController.patchProfile);
