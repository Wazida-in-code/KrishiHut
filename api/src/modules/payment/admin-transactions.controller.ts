import type { Response } from "express";
import type { AuthRequest } from "../../middleware/auth.ts";
import { listAdminTransactions } from "./admin-transactions.service.ts";

const list = async (req: AuthRequest, res: Response) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const data = await listAdminTransactions({ status });

    return res.status(200).json({
      success: true,
      message: "Transactions loaded.",
      data,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to load transactions.",
      errors: [],
    });
  }
};

export default { list };
