import { Router } from "express";
import cropsController from "./crops.controller.ts";
import { requireAdmin, requireAuth } from "../../middleware/auth.ts";

export const cropsRouter = Router();

cropsRouter.get('/', cropsController.getAllCrops)

// Crop CRUD is Admin-only (docs/06 §4.2 – §4.4, docs/07 CM-01).
cropsRouter.post('/', requireAuth, requireAdmin, cropsController.createCrop)
cropsRouter.patch('/:id', requireAuth, requireAdmin, cropsController.updateCrop)
cropsRouter.delete('/:id', requireAuth, requireAdmin, cropsController.deleteCrop)
