import { Router } from "express";
import batchesController from "./batches.controller.ts";
import { requireAuth } from "../../middleware/auth.ts";

export const batchesRouter = Router();

batchesRouter.get('/', batchesController.getAllBatch);
batchesRouter.post('/', requireAuth, batchesController.createBatch);

// Operator-only (authenticated). Placed before /:id to avoid route conflicts.
batchesRouter.get('/mine', requireAuth, batchesController.getMyBatches);
batchesRouter.get('/overview', requireAuth, batchesController.getOperatorOverview);
batchesRouter.get('/mine/:id/orders', requireAuth, batchesController.getMyBatchOrders);

// Operator actions (ownership + status rules enforced in service).
batchesRouter.patch('/mine/:id', requireAuth, batchesController.updateBatch);
batchesRouter.patch('/mine/:id/dispatch', requireAuth, batchesController.dispatchBatch);
batchesRouter.patch('/mine/:id/deliver', requireAuth, batchesController.deliverBatch);
batchesRouter.patch('/mine/:id/cancel', requireAuth, batchesController.cancelBatch);
batchesRouter.delete('/mine/:id', requireAuth, batchesController.deleteBatch);

// Public batch detail (kept after /mine routes to avoid conflicts).
batchesRouter.get('/:id', batchesController.getBatchById);

