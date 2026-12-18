import { Router } from "express";
import cropsController from "./crops.controller.ts";

export const cropsRouter = Router();

cropsRouter.get('/', cropsController.getAllCrops)