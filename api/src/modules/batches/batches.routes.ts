import { Router, type NextFunction, type Response } from "express";
import batchesController from "./batches.controller.ts";
import { verifyOperator, type AuthRequest } from "../../middleware/auth.ts";

export const batchesRouter = Router();

const requireVerifiedOperator = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user?.role !== "operator" || req.user.isVerified !== true) {
    return res.status(403).json({
      success: false,
      message: "Verified operator access required.",
      errors: [],
    });
  }
  return next();
};

batchesRouter.get('/', batchesController.getAllBatch);
batchesRouter.post('/', verifyOperator, requireVerifiedOperator, batchesController.createBatch);

// Operator-only (authenticated). Placed before /:id to avoid route conflicts.
batchesRouter.get('/mine', verifyOperator, batchesController.getMyBatches);
batchesRouter.get('/overview', verifyOperator, batchesController.getOperatorOverview);
batchesRouter.get('/mine/:id/orders', verifyOperator, batchesController.getMyBatchOrders);

// Operator actions (ownership + status rules enforced in service).
batchesRouter.patch('/mine/:id', verifyOperator, requireVerifiedOperator, batchesController.updateBatch);
batchesRouter.patch('/mine/:id/dispatch', verifyOperator, batchesController.dispatchBatch);
batchesRouter.patch('/mine/:id/deliver', verifyOperator, batchesController.deliverBatch);
batchesRouter.patch('/mine/:id/cancel', verifyOperator, batchesController.cancelBatch);
batchesRouter.delete('/mine/:id', verifyOperator, batchesController.deleteBatch);

// Public batch detail (kept after /mine routes to avoid conflicts).
batchesRouter.get('/:id', batchesController.getBatchById);

