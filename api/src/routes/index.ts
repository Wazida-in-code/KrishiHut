import { Router } from "express";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { cropsRouter } from "../modules/crops/crops.routes.ts";
import { batchesRouter } from "../modules/batches/batches.routes.ts";
import { usersRouter } from "../modules/users/users.routes.ts";

const router = Router();

router.use('/batches', batchesRouter)
router.use('/crops', cropsRouter);
router.use('/availability', availabilityRouter);
router.use('/admin/users', usersRouter);


export default router;