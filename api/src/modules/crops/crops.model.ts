import { ObjectId } from 'mongodb';
import { db } from '../../config/db.ts';

export interface ICrop {
  _id: string;
  name: string;
  category: string;
  image?: string;
  season?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}


export const cropsCollection = db.collection<ICrop>('crops')