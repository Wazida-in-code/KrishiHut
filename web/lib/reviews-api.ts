import { authFetch } from "./auth-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export type ReviewResult =
  | { ok: true; message: string; data: { rating: number; comment: string } }
  | { ok: false; message: string; errors: string[] };

/** Submits one review for the logged-in buyer's own delivered order. */
export async function submitReview(
  orderId: string,
  rating: number,
  comment: string,
): Promise<ReviewResult> {
  try {
    const response = await authFetch(`${API_URL}/api/v1/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ orderId, rating, comment }),
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
      errors?: string[];
      data?: { rating?: number; comment?: string };
    } | null;

    if (!response.ok || !body?.success) {
      return {
        ok: false,
        message: body?.message || "Failed to submit review.",
        errors: Array.isArray(body?.errors) ? body.errors : [],
      };
    }

    return {
      ok: true,
      message: body.message || "Review submitted successfully.",
      data: {
        rating: Number(body.data?.rating ?? rating),
        comment: String(body.data?.comment ?? comment),
      },
    };
  } catch {
    return {
      ok: false,
      message: "Could not reach the server. Check your connection and try again.",
      errors: [],
    };
  }
}
