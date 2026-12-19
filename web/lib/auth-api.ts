/**
 * Auth API layer (stub).
 *
 * Contracts follow docs/06 §2–§3 and docs/08 §2:
 *  1. BetterAuth handles register/login/session (cookie).
 *  2. `POST /auth/token` exchanges the session for a JWT (memory only).
 *  3. `GET /api/profile` returns name / role / image / isVerified.
 *
 * The backend auth module does not exist yet, so every function below is a
 * stub that returns the documented shape without calling the network. Replace
 * the bodies with real fetch() calls when the auth endpoints are implemented.
 */

/** docs/06 §1 — roles: user (Buyer), operator, admin. */
export type Role = "user" | "operator" | "admin";

/** Subset of `GET /api/profile` (docs/06 §3.1) that the Navbar needs. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** docs/05 §3.1 — optional profile image URL. */
  image?: string;
  isVerified?: boolean;
}

/**
 * JWT kept in memory only — never localStorage, never URLs (docs/08 §2).
 * `POST /auth/token` will fill this in once the backend exists.
 */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

/**
 * Returns the logged-in user, or null for guests.
 *
 * TODO: implement as
 *   BetterAuth session → POST /auth/token → GET /api/profile (docs/06 §2–§3)
 */
export async function getSession(): Promise<AuthUser | null> {
  // Temporary preview switch so the logged-in Navbar can be reviewed before
  // the auth backend exists. Remove this block when real auth is wired up.
  // Usage: NEXT_PUBLIC_AUTH_MOCK=true, optionally NEXT_PUBLIC_AUTH_MOCK_ROLE=admin
  if (process.env.NEXT_PUBLIC_AUTH_MOCK === "true") {
    const role = (process.env.NEXT_PUBLIC_AUTH_MOCK_ROLE ?? "user") as Role;
    const validRole: Role = role === "operator" || role === "admin" ? role : "user";
    return {
      id: "mock-user",
      name: "Preview User",
      email: "preview@krishihut.test",
      role: validRole,
      image: undefined,
      isVerified: validRole !== "operator",
    };
  }

  return null;
}

/** TODO: BetterAuth sign-out + discard the in-memory JWT (docs/08 §2). */
export async function logout(): Promise<void> {
  accessToken = null;
}
