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

const getAllBatch = async (req: Request, res: Response) => {
  const result = await batchesService.loadAllBatches({
    search: req.query.search,
    crop: req.query.crop,
    district: req.query.district,
    sort: req.query.sort,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.send({ success: true, message: "Batches loaded.", data: result });
};

const getBatchById = async (req: Request, res: Response) => {
  try {
    const batch = await batchesService.loadBatchById(String(req.params.id || ""));
    return res.json({ success: true, message: "Batch loaded.", data: batch });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({
      success: false,
      message: err.message || "Failed to load batch.",
      errors: [],
    });
  }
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

const updateBatch = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Authentication required.", errors: [] });
    if (user.role !== "operator") return res.status(403).json({ success: false, message: "Operator access required.", errors: [] });

    const batch = await batchesService.updateBatch({
      batchId: String(req.params.id || ""),
      userId: user.id,
      email: user.email,
      body: (req.body ?? {}) as Record<string, unknown>,
    });
    return res.json({ success: true, message: "Batch updated successfully.", data: batch });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({ success: false, message: err.message || "Failed to update batch.", errors: [] });
  }
};

const dispatchBatch = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Authentication required.", errors: [] });
    if (user.role !== "operator") return res.status(403).json({ success: false, message: "Operator access required.", errors: [] });

    const batch = await batchesService.markDispatched({ batchId: String(req.params.id || ""), userId: user.id, email: user.email });
    return res.json({ success: true, message: "Batch marked as dispatched.", data: batch });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({ success: false, message: err.message || "Failed to dispatch batch.", errors: [] });
  }
};

const deliverBatch = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Authentication required.", errors: [] });
    if (user.role !== "operator") return res.status(403).json({ success: false, message: "Operator access required.", errors: [] });

    const batch = await batchesService.markDelivered({ batchId: String(req.params.id || ""), userId: user.id, email: user.email });
    return res.json({ success: true, message: "Batch marked as delivered.", data: batch });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({ success: false, message: err.message || "Failed to deliver batch.", errors: [] });
  }
};

const cancelBatch = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Authentication required.", errors: [] });
    if (user.role !== "operator") return res.status(403).json({ success: false, message: "Operator access required.", errors: [] });

    const batch = await batchesService.cancelBatch({ batchId: String(req.params.id || ""), userId: user.id, email: user.email });
    return res.json({ success: true, message: "Batch cancelled.", data: batch });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({ success: false, message: err.message || "Failed to cancel batch.", errors: [] });
  }
};

const deleteBatch = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Authentication required.", errors: [] });
    if (user.role !== "operator") return res.status(403).json({ success: false, message: "Operator access required.", errors: [] });

    await batchesService.deleteBatch({ batchId: String(req.params.id || ""), userId: user.id, email: user.email });
    return res.json({ success: true, message: "Batch deleted.", data: null });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string };
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    return res.status(status).json({ success: false, message: err.message || "Failed to delete batch.", errors: [] });
  }
};

export default {
  getAllBatch,
  getBatchById,
  createBatch,
  getMyBatches,
  getOperatorOverview,
  getMyBatchOrders,
  updateBatch,
  dispatchBatch,
  deliverBatch,
  cancelBatch,
  deleteBatch,
};

