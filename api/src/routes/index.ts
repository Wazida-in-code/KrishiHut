import { Router } from "express";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { cropsRouter } from "../modules/crops/crops.routes.ts";
import { batchesRouter } from "../modules/batches/batches.routes.ts";
import { usersRouter } from "../modules/users/users.routes.ts";
import { operatorsRouter } from "../modules/users/operators.routes.ts";
import { analyticsRouter } from "../modules/analytics/analytics.routes.ts";
import { profileRouter } from "../modules/profile/profile.routes.ts";
import { paymentRouter } from "../modules/payment/payment.route.ts";
import { ordersRouter } from "../modules/orders/orders.routes.ts";
import { reviewsRouter } from "../modules/reviews/reviews.routes.ts";
import { adminTransactionsRouter } from "../modules/payment/admin-transactions.routes.ts";
import { chatRouter } from "../modules/chat/chat.routes.ts";

const router = Router();

router.use('/batches', batchesRouter)
router.use('/crops', cropsRouter);
router.use('/orders', ordersRouter);
router.use('/reviews', reviewsRouter);
router.use('/payments', paymentRouter)
router.use('/availability', availabilityRouter);
router.use('/admin/users', usersRouter);
router.use('/admin/operators', operatorsRouter);
router.use('/admin/analytics', analyticsRouter);
router.use('/admin/transactions', adminTransactionsRouter);
router.use('/profile', profileRouter);
router.use('/chats', chatRouter);


export default router;