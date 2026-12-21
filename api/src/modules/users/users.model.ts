import { ObjectId } from 'mongodb';
import { db } from '../../config/db.ts';

/** docs/05 §3.1 — chosen at registration; only Admin may change it later. */
export type UserRole = 'user' | 'operator' | 'admin';

/**
 * Application view of the BetterAuth `users` document (docs/05 §3.1).
 * BetterAuth owns authentication: the password hash lives in the
 * `accounts` collection and sessions in `sessions` — neither is part
 * of this document, and no custom code writes it.
 */
export interface IUser {
  _id: ObjectId;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  district?: string;
  address?: string;
  /** Operators only — ignored on registration for any other role. */
  farmName?: string;
  image?: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt: Date;
}


export const usersCollection = db.collection<IUser>('users')
