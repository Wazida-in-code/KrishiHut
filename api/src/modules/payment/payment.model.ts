
import { ObjectId } from 'mongodb';
import { db } from '../../config/db.ts';

export type PaymentStatus = 'VALID' | 'FAILED' | 'CANCELLED';

export interface IPayment {
  _id?: ObjectId;
  orderId: ObjectId;
  batchId: ObjectId;
  tranId: string;
  valId?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  cardType?: string;
  buyerEmail: string;
  operatorEmail: string;
  cropName: string;
  createdAt: Date;
}

export const paymentsCollection = db.collection<IPayment>('payments');

let indexesEnsured = false;

/** docs/05 §5 — unique tranId guards idempotent IPN processing (one record per attempt). */
export async function ensurePaymentIndexes(): Promise<void> {
  if (indexesEnsured) return;
  indexesEnsured = true;

  try {
    await paymentsCollection.createIndexes([
      { key: { tranId: 1 }, unique: true, name: 'payments_tranId_unique' },
      { key: { orderId: 1 }, name: 'payments_orderId' },
      { key: { status: 1 }, name: 'payments_status' },
    ]);
  } catch (err) {
    indexesEnsured = false;
    console.warn('Could not create payments indexes:', err);
  }
}
