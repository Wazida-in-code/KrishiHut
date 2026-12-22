import { ObjectId } from "mongodb";
import { usersCollection } from "./users.model.ts";

export interface UserListQuery {
  role?: string;
  page: number;
  limit: number;
}

export interface UserListItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  district: string;
  role: string;
  isActive: boolean;
  isVerified: boolean;
  createdAt: Date;
}

export interface UserListResult {
  items: UserListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type UserRole = "user" | "operator" | "admin";

export class ServiceError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const ALLOWED_ROLES = new Set<UserRole>(["user", "operator", "admin"]);

function toObjectId(id: string): ObjectId | null {
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}

function toSafeUser(record: Record<string, unknown>) {
  return {
    id: String(record._id),
    name: typeof record.name === "string" ? record.name : "",
    email: typeof record.email === "string" ? record.email : "",
    phone: typeof record.phone === "string" ? record.phone : "",
    district: typeof record.district === "string" ? record.district : "",
    role: typeof record.role === "string" ? record.role : "user",
    // isActive is not in the current schema; default to true when absent.
    isActive: record.isActive !== false,
    isVerified: record.isVerified === true,
    createdAt:
      record.createdAt instanceof Date
        ? record.createdAt
        : new Date(String(record.createdAt ?? "")),
  };
}

/**
 * Returns a paginated list of users for the admin dashboard.
 * Only safe profile fields are projected — no password/hash/auth secrets.
 */
export async function listUsers(query: UserListQuery): Promise<UserListResult> {
  const filter: Record<string, unknown> = {};
  if (query.role && ALLOWED_ROLES.has(query.role as UserRole)) {
    filter.role = query.role;
  }

  const safePage = Math.max(1, query.page);
  const safeLimit = Math.min(50, Math.max(1, query.limit));
  const skip = (safePage - 1) * safeLimit;

  const [items, total] = await Promise.all([
    usersCollection
      .find(filter, {
        projection: {
          name: 1,
          email: 1,
          phone: 1,
          district: 1,
          role: 1,
          isActive: 1,
          isVerified: 1,
          createdAt: 1,
        },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .toArray(),
    usersCollection.countDocuments(filter),
  ]);

  return {
    items: items.map((user) => toSafeUser(user as Record<string, unknown>)),
    page: safePage,
    limit: safeLimit,
    total,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

export async function updateUserRole(params: {
  userId: string;
  role: string;
  actorId: string;
}) {
  if (!ALLOWED_ROLES.has(params.role as UserRole)) {
    throw new ServiceError(400, "Invalid role.");
  }

  const objectId = toObjectId(params.userId);
  if (!objectId) {
    throw new ServiceError(404, "User not found.");
  }

  if (String(objectId) === String(params.actorId)) {
    throw new ServiceError(400, "You cannot change your own role.");
  }

  const existing = await usersCollection.findOne({ _id: objectId });
  if (!existing) {
    throw new ServiceError(404, "User not found.");
  }

  await usersCollection.updateOne(
    { _id: objectId },
    { $set: { role: params.role as UserRole } },
  );

  const updated = await usersCollection.findOne(
    { _id: objectId },
    {
      projection: {
        name: 1,
        email: 1,
        phone: 1,
        district: 1,
        role: 1,
        isActive: 1,
        isVerified: 1,
        createdAt: 1,
      },
    },
  );

  if (!updated) {
    throw new ServiceError(404, "User not found.");
  }

  return toSafeUser(updated as Record<string, unknown>);
}

export async function verifyOperator(params: {
  userId: string;
  action: string;
}) {
  if (params.action !== "approve" && params.action !== "reject") {
    throw new ServiceError(400, "Invalid action.");
  }

  const objectId = toObjectId(params.userId);
  if (!objectId) {
    throw new ServiceError(404, "User not found.");
  }

  const existing = await usersCollection.findOne({ _id: objectId });
  if (!existing) {
    throw new ServiceError(404, "User not found.");
  }

  if (existing.role !== "operator") {
    throw new ServiceError(409, "User is not an operator.");
  }

  const isVerified = params.action === "approve";

  await usersCollection.updateOne({ _id: objectId }, { $set: { isVerified } });

  const updated = await usersCollection.findOne(
    { _id: objectId },
    {
      projection: {
        name: 1,
        email: 1,
        phone: 1,
        district: 1,
        role: 1,
        isActive: 1,
        isVerified: 1,
        createdAt: 1,
      },
    },
  );

  if (!updated) {
    throw new ServiceError(404, "User not found.");
  }

  return toSafeUser(updated as Record<string, unknown>);
}
