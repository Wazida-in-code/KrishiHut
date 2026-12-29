import type { Role } from "@/lib/auth-api";
import { authFetch } from "@/lib/auth-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  district: string;
  role: Role;
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
}

export interface AdminUsersResponse {
  items: AdminUser[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type AdminUsersResult =
  | { ok: true; data: AdminUsersResponse }
  | { ok: false; message: string; status?: number };

export type AdminActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string; status?: number };

/** Fetches registered users for the admin dashboard (admin session required). */
export async function getAdminUsers(params: {
  page: number;
  limit: number;
  role?: string;
}): Promise<AdminUsersResult> {
  const search = new URLSearchParams();
  search.set("page", String(params.page));
  search.set("limit", String(params.limit));
  if (params.role) search.set("role", params.role);

  try {
    const response = await authFetch(
      `${API_URL}/api/v1/admin/users?${search.toString()}`,
      {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      },
    );

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
      data?: AdminUsersResponse;
    } | null;

    if (!response.ok || !body?.success || !body.data) {
      return {
        ok: false,
        message:
          body?.message ??
          (response.status === 401
            ? "Authentication required."
            : response.status === 403
              ? "Admin access required."
              : "Failed to load users."),
        status: response.status,
      };
    }

    return { ok: true, data: body.data };
  } catch {
    return {
      ok: false,
      message: "Could not reach the server. Check your connection and try again.",
    };
  }
}

export async function updateAdminUserRole(params: {
  userId: string;
  role: Role;
}): Promise<AdminActionResult> {
  try {
    const response = await authFetch(`${API_URL}/api/v1/admin/users/${params.userId}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: params.role }),
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
    } | null;

    if (!response.ok || !body?.success) {
      return {
        ok: false,
        message: body?.message ?? "Failed to update role.",
        status: response.status,
      };
    }

    return { ok: true, message: body.message ?? "Role updated." };
  } catch {
    return { ok: false, message: "Could not reach the server. Check your connection and try again." };
  }
}

export async function verifyOperatorUser(params: {
  userId: string;
  action: "approve" | "reject";
}): Promise<AdminActionResult> {
  try {
    const response = await authFetch(`${API_URL}/api/v1/admin/operators/${params.userId}/verify`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: params.action }),
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
    } | null;

    if (!response.ok || !body?.success) {
      return {
        ok: false,
        message: body?.message ?? "Failed to update verification.",
        status: response.status,
      };
    }

    return { ok: true, message: body.message ?? "Verification updated." };
  } catch {
    return { ok: false, message: "Could not reach the server. Check your connection and try again." };
  }
}

/** Batch status as stored in the `batches` collection (docs/05 §3.3). */
export type AdminBatchStatus = "open" | "dispatched" | "delivered" | "cancelled";

/** One row of the admin batches table, mapped from the raw batch document. */
export interface AdminBatch {
  id: string;
  cropName: string;
  operatorName: string;
  farmName: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  status: AdminBatchStatus;
}

export type AdminBatchesResult =
  | { ok: true; data: AdminBatch[] }
  | { ok: false; message: string; status?: number };

/**
 * Fetches every batch for the admin batches page.
 * Reuses the existing `GET /api/v1/batches` endpoint (no new backend route).
 */
export async function getAdminBatches(): Promise<AdminBatchesResult> {
  try {
    const rawItems: Record<string, unknown>[] = [];
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
      const response = await fetch(`${API_URL}/api/v1/batches?page=${page}&limit=50`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const body = (await response.json().catch(() => null)) as {
        data?:
          | Record<string, unknown>[]
          | { items?: Record<string, unknown>[]; totalPages?: number };
      } | null;

      const pageItems = Array.isArray(body?.data)
        ? body.data
        : Array.isArray(body?.data?.items)
          ? body.data.items
          : null;

      if (!response.ok || !pageItems) {
        return { ok: false, message: "Failed to load batches.", status: response.status };
      }

      rawItems.push(...pageItems);

      if (Array.isArray(body?.data)) break;
      const reportedPages =
        typeof body?.data?.totalPages === "number" ? body.data.totalPages : 1;
      totalPages = Math.max(1, reportedPages);
      page += 1;
    }

    const items: AdminBatch[] = rawItems.map((record) => ({
      id: String(record._id ?? ""),
      cropName: typeof record.cropName === "string" ? record.cropName : "",
      operatorName: typeof record.operatorName === "string" ? record.operatorName : "",
      farmName: typeof record.farmName === "string" ? record.farmName : "",
      district: typeof record.district === "string" ? record.district : "",
      harvestDate: typeof record.harvestDate === "string" ? record.harvestDate : "",
      totalKg: typeof record.totalKg === "number" ? record.totalKg : 0,
      availableKg: typeof record.availableKg === "number" ? record.availableKg : 0,
      status:
        record.status === "dispatched" || record.status === "delivered" || record.status === "cancelled"
          ? record.status
          : "open",
    }));

    return { ok: true, data: items };
  } catch {
    return { ok: false, message: "Could not reach the server. Check your connection and try again." };
  }
}

/** One row of the admin crops table, mapped from the raw crop document. */
export interface AdminCrop {
  id: string;
  name: string;
  image: string;
  category: string;
  season: string;
  description: string;
  isActive: boolean;
  createdAt: string;
}

/** Fields accepted by `POST /api/v1/crops` and `PATCH /api/v1/crops/:id`. */
export interface CropInput {
  name?: string;
  image?: string;
  category?: string;
  season?: string;
  description?: string;
  isActive?: boolean;
}

export type AdminCropsResult =
  | { ok: true; data: AdminCrop[] }
  | { ok: false; message: string; status?: number };

export type AdminCropResult =
  | { ok: true; message: string }
  | { ok: false; message: string; status?: number };

/** Fetches all crops (active and inactive) for the admin crops page. */
export async function getAdminCrops(): Promise<AdminCropsResult> {
  try {
    const response = await authFetch(`${API_URL}/api/v1/crops`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    const body = (await response.json().catch(() => null)) as {
      data?: Record<string, unknown>[];
    } | null;

    if (!response.ok || !Array.isArray(body?.data)) {
      return {
        ok: false,
        message:
          response.status === 401
            ? "Authentication required."
            : "Failed to load crops.",
        status: response.status,
      };
    }

    const items: AdminCrop[] = body.data.map((record) => ({
      id: String(record._id ?? ""),
      name: typeof record.name === "string" ? record.name : "",
      image: typeof record.image === "string" ? record.image : "",
      category: typeof record.category === "string" ? record.category : "",
      season: typeof record.season === "string" ? record.season : "",
      description: typeof record.description === "string" ? record.description : "",
      isActive: record.isActive !== false,
      createdAt: typeof record.createdAt === "string" ? record.createdAt : "",
    }));

    return { ok: true, data: items };
  } catch {
    return {
      ok: false,
      message: "Could not reach the server. Check your connection and try again.",
    };
  }
}

/** Shared caller for the crop write endpoints (create / update / delete). */
async function sendCropRequest(
  path: string,
  init: RequestInit,
  fallback: string,
): Promise<AdminCropResult> {
  try {
    const response = await authFetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
    } | null;

    if (!response.ok || !body?.success) {
      return {
        ok: false,
        message:
          body?.message ??
          (response.status === 401
            ? "Authentication required."
            : response.status === 403
              ? "Admin access required."
              : fallback),
        status: response.status,
      };
    }

    return { ok: true, message: body.message ?? "Done." };
  } catch {
    return {
      ok: false,
      message: "Could not reach the server. Check your connection and try again.",
    };
  }
}

export function createAdminCrop(input: CropInput): Promise<AdminCropResult> {
  return sendCropRequest(
    "/api/v1/crops",
    { method: "POST", body: JSON.stringify(input) },
    "Failed to create crop.",
  );
}

export function updateAdminCrop(
  id: string,
  patch: CropInput,
): Promise<AdminCropResult> {
  return sendCropRequest(
    `/api/v1/crops/${id}`,
    { method: "PATCH", body: JSON.stringify(patch) },
    "Failed to update crop.",
  );
}

export function deleteAdminCrop(id: string): Promise<AdminCropResult> {
  return sendCropRequest(
    `/api/v1/crops/${id}`,
    { method: "DELETE" },
    "Failed to delete crop.",
  );
}

// ---------------------------------------------------------------------------
// Admin dashboard analytics (GET /api/v1/admin/analytics)
// ---------------------------------------------------------------------------

export interface AdminAnalyticsSummary {
  totalUsers: number;
  totalOperators: number;
  pendingOperators: number;
  totalBatches: number;
  totalRevenueBdt: number;
}

export interface AdminMonthlyOrderPoint {
  month: string;
  label: string;
  orders: number;
  revenueBdt: number;
}

export interface AdminAnalytics {
  summary: AdminAnalyticsSummary;
  monthlyOrders: AdminMonthlyOrderPoint[];
}

export type AdminAnalyticsResult =
  | { ok: true; data: AdminAnalytics }
  | { ok: false; message: string; status?: number };

/** Fetches admin overview analytics (admin session required). */
export async function getAdminAnalytics(): Promise<AdminAnalyticsResult> {
  try {
    const response = await authFetch(`${API_URL}/api/v1/admin/analytics`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
      data?: AdminAnalytics;
    } | null;

    if (!response.ok || !body?.success || !body.data) {
      return {
        ok: false,
        message:
          body?.message ??
          (response.status === 401
            ? "Authentication required."
            : response.status === 403
              ? "Admin access required."
              : "Failed to load analytics."),
        status: response.status,
      };
    }

    return { ok: true, data: body.data };
  } catch {
    return {
      ok: false,
      message: "Could not reach the server. Check your connection and try again.",
    };
  }
}
