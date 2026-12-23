import type { Response } from "express";
import type { AuthRequest } from "../../middleware/auth.ts";
import { getAdminAnalytics } from "./analytics.service.ts";

const getOverview = async (_req: AuthRequest, res: Response) => {
  try {
    const data = await getAdminAnalytics();

    return res.status(200).json({
      success: true,
      message: "Analytics fetched successfully.",
      data,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch analytics.",
      errors: [],
    });
  }
};

export default {
  getOverview,
};
