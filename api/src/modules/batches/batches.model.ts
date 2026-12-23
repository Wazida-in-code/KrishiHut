import { ObjectId } from 'mongodb';
import { db } from '../../config/db.ts';

export type BatchStatus = 'open' | 'dispatched' | 'delivered' | 'cancelled';

export interface IBatch {
  _id: ObjectId;
  cropId: ObjectId;
  cropName: string;
  category: string;
  title: string;
  description?: string;
  image?: string;
  district: string;
  harvestDate: Date;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: BatchStatus;
  /** The authenticated operator who created the batch. */
  operatorId?: ObjectId;
  operatorName: string;
  operatorEmail: string;
  farmName: string;
  createdAt: Date;
}


export const batchCollection = db.collection<IBatch>('batches');