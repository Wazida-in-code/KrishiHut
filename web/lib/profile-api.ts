export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: "user" | "operator" | "admin";
  phone: string;
  district: string;
  address: string;
  farmName: string;
  image: string;
  isVerified: boolean;
}

export type ProfileResult =
  | { ok: true; data: UserProfile }
  | { ok: false; message: string; status?: number };

export type ProfileUpdateResult =
  | { ok: true; data: UserProfile; message: string }
  | { ok: false; message: string; status?: number };

import { authFetch } from "@/lib/auth-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function toProfile(data: Record<string, unknown>): UserProfile {
  const role = data.role === "operator" || data.role === "admin" ? data.role : "user";
  return {
    id: typeof data.id === "string" ? data.id : "",
    name: typeof data.name === "string" ? data.name : "",
    email: typeof data.email === "string" ? data.email : "",
    role,
    phone: typeof data.phone === "string" ? data.phone : "",
    district: typeof data.district === "string" ? data.district : "",
    address: typeof data.address === "string" ? data.address : "",
    farmName: typeof data.farmName === "string" ? data.farmName : "",
    image: typeof data.image === "string" ? data.image : "",
    isVerified: data.isVerified === true,
  };
}

export async function getMyProfile(): Promise<ProfileResult> {
  try {
    const response = await authFetch(`${API_URL}/api/v1/profile`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
      data?: Record<string, unknown>;
    } | null;

    if (!response.ok || !body?.success || !body.data) {
      return {
        ok: false,
        message: body?.message ?? "Failed to load profile.",
        status: response.status,
      };
    }

    return { ok: true, data: toProfile(body.data) };
  } catch {
    return { ok: false, message: "Could not reach the server. Check your connection and try again." };
  }
}

export interface ProfileUpdateInput {
  name: string;
  phone: string;
  district: string;
  address: string;
  image: string;
  farmName?: string;
}

export async function updateMyProfile(input: ProfileUpdateInput): Promise<ProfileUpdateResult> {
  try {
    const response = await authFetch(`${API_URL}/api/v1/profile`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
      data?: Record<string, unknown>;
    } | null;

    if (!response.ok || !body?.success || !body.data) {
      return {
        ok: false,
        message: body?.message ?? "Failed to update profile.",
        status: response.status,
      };
    }

    return {
      ok: true,
      data: toProfile(body.data),
      message: body.message ?? "Profile updated successfully.",
    };
  } catch {
    return { ok: false, message: "Could not reach the server. Check your connection and try again." };
  }
}
