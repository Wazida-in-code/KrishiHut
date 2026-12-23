import { Router } from "express";
import batchesController from "./batches.controller.ts";
import { requireAuth } from "../../middleware/auth.ts";

export const batchesRouter = Router();

batchesRouter.get('/', batchesController.getAllBatch);
batchesRouter.post('/', requireAuth, batchesController.createBatch);
