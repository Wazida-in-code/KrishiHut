import { ObjectId } from 'mongodb';
import { db } from '../../config/db.ts';

/**
 * One review per delivered order. Private buyer details are intentionally
 * not stored here so public rating data never exposes user information.
 */
export interface IReview {
  _id?: ObjectId;
  orderId: ObjectId;
  batchId: ObjectId;
  /** Lowercased operator email used to group reviews by farmer group. */
  operatorKey: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

export const reviewsCollection = db.collection<IReview>('reviews');

let indexesEnsured = false;

export async function ensureReviewIndexes(): Promise<void> {
  if (indexesEnsured) return;
  indexesEnsured = true;

  try {
    await reviewsCollection.createIndexes([
      { key: { orderId: 1 }, unique: true, name: 'reviews_orderId_unique' },
      { key: { operatorKey: 1 }, name: 'reviews_operatorKey' },
      { key: { batchId: 1 }, name: 'reviews_batchId' },
    ]);
  } catch (err) {
    indexesEnsured = false;
    console.warn('Could not create reviews indexes:', err);
  }
}
