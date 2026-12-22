import type { Response } from "express";
import type { AuthRequest } from "../../middleware/auth.ts";
import { listUsers, ServiceError, updateUserRole, verifyOperator } from "./users.service.ts";

const getAllUsers = async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limitRaw = parseInt(String(req.query.limit ?? "10"), 10) || 10;
    const limit = Math.min(50, Math.max(1, limitRaw));
    const role = typeof req.query.role === "string" ? req.query.role : undefined;

    const result = await listUsers({ page, limit, role });

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully.",
      data: result,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users.",
      errors: [],
    });
  }
};

const changeUserRole = async (req: AuthRequest, res: Response) => {
  try {
    const userId = String(req.params.id ?? "");
    const role = typeof req.body?.role === "string" ? req.body.role : "";
    const actorId = req.user?.id ?? "";

    const updated = await updateUserRole({ userId, role, actorId });

    return res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: updated,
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
      message: "Failed to update user role.",
      errors: [],
    });
  }
};

const verifyOperatorStatus = async (req: AuthRequest, res: Response) => {
  try {
    const userId = String(req.params.id ?? "");
    const action = typeof req.body?.action === "string" ? req.body.action : "";

    const updated = await verifyOperator({ userId, action });

    return res.status(200).json({
      success: true,
      message:
        action === "approve" ? "Operator approved." : "Operator rejected.",
      data: { id: updated.id, isVerified: updated.isVerified },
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
      message: "Failed to update operator verification.",
      errors: [],
    });
  }
};

export default {
  getAllUsers,
  changeUserRole,
  verifyOperatorStatus,
};
