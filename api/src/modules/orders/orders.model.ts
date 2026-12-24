import { ObjectId } from 'mongodb';
import { db } from '../../config/db.ts';

export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'failed' | 'cancelled';
export type OrderPaymentStatus = 'unpaid' | 'paid' | 'refund_pending';

/** docs/05 §3.4 — snapshot fields copied from the batch at order time (Mixed). */
export interface IOrder {
  _id?: ObjectId;
  batchId: ObjectId;
  batchTitle: unknown;
  cropName: unknown;
  image?: unknown;
  harvestDate: unknown;
  operatorEmail: string;
  farmName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  tranId: string;
  createdAt: Date;
}

export const ordersCollection = db.collection<IOrder>('orders');

let indexesEnsured = false;

/** docs/05 §5 — indexes for the orders collection, created once per process. */
export async function ensureOrderIndexes(): Promise<void> {
  if (indexesEnsured) return;
  indexesEnsured = true;

  try {
    await ordersCollection.createIndexes([
      { key: { buyerEmail: 1, createdAt: -1 }, name: 'orders_buyerEmail_createdAt' },
      { key: { batchId: 1, status: 1 }, name: 'orders_batchId_status' },
      { key: { tranId: 1 }, unique: true, name: 'orders_tranId_unique' },
      { key: { status: 1 }, name: 'orders_status' },
    ]);
  } catch (err) {
    indexesEnsured = false;
    console.warn('Could not create orders indexes:', err);
  }
}
