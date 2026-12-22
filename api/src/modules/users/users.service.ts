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

const ALLOWED_ROLES = new Set(["user", "operator", "admin"]);

/**
 * Returns a paginated list of users for the admin dashboard.
 * Only safe profile fields are projected — no password/hash/auth secrets.
 */
export async function listUsers(query: UserListQuery): Promise<UserListResult> {
  const filter: Record<string, unknown> = {};
  if (query.role && ALLOWED_ROLES.has(query.role)) {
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
    items: items.map((user) => {
      const record = user as Record<string, unknown>;
      return {
        id: String(user._id),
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
    }),
    page: safePage,
    limit: safeLimit,
    total,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}
