import type { Response } from "express";
import type { AuthRequest } from "../../middleware/auth.ts";
import { getMyProfile, ServiceError, updateMyProfile } from "./profile.service.ts";

const getProfile = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id ?? "";
    const data = await getMyProfile(userId);

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully.",
      data,
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        errors: [],
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch profile.",
      errors: [],
    });
  }
};

const patchProfile = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id ?? "";
    const role = req.user?.role ?? "user";

    const data = await updateMyProfile({
      userId,
      role,
      input: (req.body ?? {}) as Record<string, unknown>,
    });

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data,
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        errors: [],
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update profile.",
      errors: [],
    });
  }
};

export default {
  getProfile,
  patchProfile,
};
