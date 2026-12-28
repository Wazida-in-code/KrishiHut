import { Router } from 'express';
import ordersController from './orders.controller.ts';
import { verifyUser } from '../../middleware/auth.ts';

export const ordersRouter = Router();

// Buyer-only; role and order rules are enforced in the controller/service.
ordersRouter.get('/', verifyUser, ordersController.listMine);
ordersRouter.post('/', verifyUser, ordersController.create);
