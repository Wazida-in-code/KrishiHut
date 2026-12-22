import type { Response } from "express";
import type { AuthRequest } from "../../middleware/auth.ts";
import { listUsers } from "./users.service.ts";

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

export default {
  getAllUsers,
};
