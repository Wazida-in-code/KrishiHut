import { Router } from 'express';
import ordersController from './orders.controller.ts';
import { requireAuth } from '../../middleware/auth.ts';

export const ordersRouter = Router();

// Buyer-only; role and order rules are enforced in the controller/service.
ordersRouter.get('/', requireAuth, ordersController.listMine);
ordersRouter.post('/', requireAuth, ordersController.create);
