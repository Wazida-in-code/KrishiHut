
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
