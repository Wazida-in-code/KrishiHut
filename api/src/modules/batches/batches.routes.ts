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
