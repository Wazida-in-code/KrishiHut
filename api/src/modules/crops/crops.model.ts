import { ObjectId } from 'mongodb';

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