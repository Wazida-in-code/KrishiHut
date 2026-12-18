import { Router } from "express";
import batchesController from "./batches.controller.ts";

export const batchesRouter = Router();

batchesRouter.get('/', batchesController.getAllBatch)