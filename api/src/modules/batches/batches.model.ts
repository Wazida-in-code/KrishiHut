import { ObjectId } from 'mongodb';

export type BatchStatus = 'open' | 'dispatched' | 'delivered' | 'cancelled';

export interface IBatch {
  _id?: string;
  cropId: string;
  cropName: string;
  category: string;
  title: string;
  description?: string;
  image?: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: BatchStatus;
  operatorName: string;
  operatorEmail: string;
  farmName: string;
  createdAt: string;
}