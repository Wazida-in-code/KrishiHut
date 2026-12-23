import type { Request, Response } from "express";
import type { AuthRequest } from "../../middleware/auth.ts";
import batchesService from "./batches.service.ts";

export class ServiceError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const getAllBatch = async (_req: Request, res: Response) => {
  const batches = await batchesService.loadAllBatches();
  res.send({ data: batches });
};

const createBatch = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Authentication required.", errors: [] });
    }
    if (user.role !== "operator") {
      return res.status(403).json({ success: false, message: "Only operators can create batches.", errors: [] });
    }
    if (user.isVerified !== true) {
      return res.status(403).json({ success: false, message: "Operator verification is required before creating batches.", errors: [] });
    }

    const batch = await batchesService.createBatch({
      userId: user.id,
      body: (req.body ?? {}) as Record<string, unknown>,
    });

    return res.status(201).json({
      success: true,
      message: "Batch created successfully.",
      data: batch,
    });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({
      success: false,
      message: err.message || "Failed to create batch.",
      errors: [],
    });
  }
};

const getMyBatches = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Authentication required.", errors: [] });
    }
    if (user.role !== "operator") {
      return res.status(403).json({ success: false, message: "Operator access required.", errors: [] });
    }

    const batches = await batchesService.loadMyBatches({ userId: user.id, email: user.email });
    return res.json({ success: true, message: "Batches loaded.", data: batches });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({ success: false, message: err.message || "Failed to load batches.", errors: [] });
  }
};

const getOperatorOverview = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Authentication required.", errors: [] });
    }
    if (user.role !== "operator") {
      return res.status(403).json({ success: false, message: "Operator access required.", errors: [] });
    }

    const data = await batchesService.getOperatorOverview({ userId: user.id, email: user.email });
    return res.json({ success: true, message: "Overview loaded.", data });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({ success: false, message: err.message || "Failed to load overview.", errors: [] });
  }
};

const getMyBatchOrders = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Authentication required.", errors: [] });
    }
    if (user.role !== "operator") {
      return res.status(403).json({ success: false, message: "Operator access required.", errors: [] });
    }

    const batchId = String(req.params.id || "");
    const data = await batchesService.getMyBatchOrders({ userId: user.id, email: user.email, batchId });
    return res.json({ success: true, message: "Batch orders loaded.", data });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({ success: false, message: err.message || "Failed to load batch orders.", errors: [] });
  }
};

export default {
  getAllBatch,
  createBatch,
  getMyBatches,
  getOperatorOverview,
  getMyBatchOrders,
};
