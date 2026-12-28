import type { Response } from 'express';
import type { AuthRequest } from '../../middleware/auth.ts';
import { createReview } from './reviews.service.ts';

const create = async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: 'Authentication required.', errors: [] });
    }
    if (user.role !== 'user') {
      return res.status(403).json({ success: false, message: 'Only buyers can submit reviews.', errors: [] });
    }

    const review = await createReview({
      userId: user.id,
      email: user.email,
      body: (req.body ?? {}) as Record<string, unknown>,
    });

    return res.status(201).json({
      success: true,
      message: 'Review submitted successfully.',
      data: review,
    });
  } catch (error) {
    const err = error as { statusCode?: number; message?: string; errors?: string[] };
    const status = typeof err.statusCode === 'number' ? err.statusCode : 500;
    return res.status(status).json({
      success: false,
      message: err.message || 'Failed to submit review.',
      errors: Array.isArray(err.errors) ? err.errors : [],
    });
  }
};

export default { create };
