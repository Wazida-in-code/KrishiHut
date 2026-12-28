import { Router } from 'express';
import reviewsController from './reviews.controller.ts';
import { verifyUser } from '../../middleware/auth.ts';

export const reviewsRouter = Router();

// Buyer-only; ownership, delivered status and duplicate rules are enforced in the service.
reviewsRouter.post('/', verifyUser, reviewsController.create);
