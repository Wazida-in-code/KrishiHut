import { Router } from "express";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { cropsRouter } from "../modules/crops/crops.routes.ts";

const router = Router();
router.use('/crops', cropsRouter);
router.use('/availability', availabilityRouter);


export default router;