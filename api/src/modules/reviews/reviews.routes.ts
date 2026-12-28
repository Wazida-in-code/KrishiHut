import { Router } from 'express';
import reviewsController from './reviews.controller.ts';
import { verifyUser } from '../../middleware/auth.ts';

export const reviewsRouter = Router();

// Public: safe review cards for the home page (no buyer private data).
reviewsRouter.get('/', reviewsController.listPublic);

// Buyer-only; ownership, delivered status and duplicate rules are enforced in the service.
reviewsRouter.post('/', verifyUser, reviewsController.create);
