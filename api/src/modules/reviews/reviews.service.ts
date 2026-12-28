import { ObjectId } from 'mongodb';
import { batchCollection } from '../batches/batches.model.ts';
import { ordersCollection } from '../orders/orders.model.ts';
import { ensureReviewIndexes, reviewsCollection, type IReview } from './reviews.model.ts';

class ServiceError extends Error {
  statusCode: number;
  errors: string[];

  constructor(statusCode: number, message: string, errors: string[] = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export type OperatorRating = {
  averageRating: number;
  reviewCount: number;
};

/** Safe review fields returned to the client (no buyer or operator private data). */
export type PublicReview = {
  _id: ObjectId;
  orderId: ObjectId;
  batchId: ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
};

function toPublicReview(review: IReview): PublicReview {
  return {
    _id: review._id!,
    orderId: review.orderId,
    batchId: review.batchId,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
  };
}

/**
 * Returns average rating and review count per farmer group, calculated from
 * valid submitted reviews only (rating 1-5, non-empty comment).
 */
export async function getOperatorRatings(): Promise<Map<string, OperatorRating>> {
  const rows = await reviewsCollection
    .aggregate<{ _id: string; averageRating: number; reviewCount: number }>([
      { $match: { rating: { $gte: 1, $lte: 5 }, comment: { $type: 'string', $ne: '' } } },
      {
        $group: {
          _id: '$operatorKey',
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const ratings = new Map<string, OperatorRating>();
  for (const row of rows) {
    if (typeof row._id !== 'string') continue;
    ratings.set(row._id, {
      averageRating: Math.round(Number(row.averageRating) * 10) / 10,
      reviewCount: Number(row.reviewCount) || 0,
    });
  }
  return ratings;
}

/** Creates a single review for a buyer's own delivered order. */
export async function createReview(params: {
  userId: string;
  email: string;
  body: Record<string, unknown>;
}): Promise<PublicReview> {
  const orderIdRaw = typeof params.body.orderId === 'string' ? params.body.orderId.trim() : '';
  const rating = Number(params.body.rating);
  const comment = typeof params.body.comment === 'string' ? params.body.comment.trim() : '';

  const errors: string[] = [];
  if (!ObjectId.isValid(orderIdRaw)) errors.push('A valid orderId is required.');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push('Rating must be a whole number from 1 to 5.');
  }
  if (comment.length < 3 || comment.length > 300) {
    errors.push('Review must be between 3 and 300 characters.');
  }
  if (errors.length > 0) {
    throw new ServiceError(400, 'Invalid review details.', errors);
  }

  const email = params.email.toLowerCase().trim();
  if (!email) throw new ServiceError(401, 'Authentication required.');

  const orderObjectId = new ObjectId(orderIdRaw);
  const order = await ordersCollection.findOne({
    _id: orderObjectId,
    buyerEmail: email,
  });
  if (!order) throw new ServiceError(404, 'Order not found.');

  if (order.status !== 'delivered' || order.paymentStatus !== 'paid') {
    throw new ServiceError(400, 'You can review only successfully delivered orders.');
  }

  await ensureReviewIndexes();
  const existing = await reviewsCollection.findOne({ orderId: orderObjectId });
  if (existing) throw new ServiceError(409, 'You have already reviewed this order.');

  const batch = await batchCollection.findOne(
    { _id: order.batchId },
    { projection: { operatorEmail: 1 } },
  );
  const operatorKey = (
    (batch && typeof batch.operatorEmail === 'string' ? batch.operatorEmail : order.operatorEmail) || ''
  )
    .toLowerCase()
    .trim();

  const doc: Omit<IReview, '_id'> = {
    orderId: orderObjectId,
    batchId: order.batchId,
    operatorKey,
    rating,
    comment,
    createdAt: new Date(),
  };

  try {
    const result = await reviewsCollection.insertOne(doc as IReview);
    return toPublicReview({ _id: result.insertedId, ...doc });
  } catch (err) {
    // Unique index on orderId is the final duplicate guard.
    if ((err as { code?: number }).code === 11000) {
      throw new ServiceError(409, 'You have already reviewed this order.');
    }
    throw err;
  }
}

export type PublicReviewCard = {
  _id: ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
  cropName: string;
  farmName: string;
};

/** Public reviews for the home page (no buyer private data). */
export async function listPublicReviews(limit = 12): Promise<PublicReviewCard[]> {
  const safeLimit = Math.min(24, Math.max(1, Number(limit) || 12));

  const rows = await reviewsCollection
    .aggregate<PublicReviewCard>([
      { $match: { rating: { $gte: 1, $lte: 5 }, comment: { $type: 'string', $ne: '' } } },
      { $sort: { createdAt: -1 } },
      { $limit: safeLimit },
      {
        $lookup: {
          from: 'batches',
          localField: 'batchId',
          foreignField: '_id',
          as: 'batch',
        },
      },
      { $addFields: { batch: { $arrayElemAt: ['$batch', 0] } } },
      {
        $project: {
          _id: 1,
          rating: 1,
          comment: 1,
          createdAt: 1,
          cropName: { $ifNull: ['$batch.cropName', 'Fresh harvest'] },
          farmName: { $ifNull: ['$batch.farmName', 'KrishiHut farm'] },
        },
      },
    ])
    .toArray();

  return rows;
}
