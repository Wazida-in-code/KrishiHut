import type { Role } from "@/lib/auth-api";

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
    const response = await fetch(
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
    const response = await fetch(`${API_URL}/api/v1/admin/users/${params.userId}`, {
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
    const response = await fetch(`${API_URL}/api/v1/admin/operators/${params.userId}/verify`, {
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
