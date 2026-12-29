/**
 * Auth API layer.
 *
 * Contracts follow docs/06 §2–§3 and docs/08 §1–§2:
 *  1. Registration, sign-in, session and logout call BetterAuth's built-in
 *     endpoints, mounted by Express at `/api/auth` (docs/06 §2.1).
 *  2. `POST /auth/token` will exchange the session for a JWT (memory only) —
 *     not implemented yet.
 *  3. `GET /api/profile` returns name / role / image / isVerified — not
 *     implemented yet.
 *
 * `register()`, `login()`, `getSession()` and `logout()` are wired to
 * BetterAuth; the in-memory JWT helpers stay stubs until `POST /auth/token`
 * exists.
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
/**
 * JWT kept in memory only � never localStorage, never URLs (docs/08 �2).
 */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}

/** Exchanges the BetterAuth session cookie for a JWT (docs/06 �2.2). */
export async function requestAccessToken(): Promise<string | null> {
  try {
    const response = await fetch(`${API_URL}/auth/token`, {
      method: "POST",
      credentials: "include",
    });

    const body = (await response.json().catch(() => null)) as {
      success?: boolean;
      data?: { token?: unknown };
    } | null;

    if (!response.ok || !body?.success || typeof body.data?.token !== "string") {
      clearAccessToken();
      return null;
    }

    accessToken = body.data.token;
    return accessToken;
  } catch {
    clearAccessToken();
    return null;
  }
}

export async function ensureAccessToken(): Promise<string | null> {
  if (accessToken) return accessToken;
  return requestAccessToken();
}

export async function getAuthHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
  const token = await ensureAccessToken();
  if (!token) return { ...extra };
  return { ...extra, Authorization: `Bearer ${token}` };
}

/** Fetch wrapper for protected API requests. Adds Bearer token and retries once on 401. */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const makeRequest = async (token: string | null) => {
    const headers = new Headers(init.headers ?? {});
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(input, { ...init, headers });
  };

  let token = await ensureAccessToken();
  let response = await makeRequest(token);

  if (response.status === 401) {
    // Token missing/expired: clear and try once with a fresh token from the session.
    clearAccessToken();
    token = await requestAccessToken();
    if (token) {
      response = await makeRequest(token);
    }
    if (response.status === 401) {
      clearAccessToken();
    }
  }

  return response;
}

/** Base URL of the Express API (docs/06 §1). */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

/**
 * Returns the logged-in user from the BetterAuth session cookie
 * (`GET /api/auth/get-session`), or null for guests. Never throws —
 * a missing API or failed request just means "guest".
 */
export async function getSession(): Promise<AuthUser | null> {
  // Temporary preview switch so the logged-in Navbar can be reviewed before
  // the auth backend exists. Remove this block when real auth is wired up.
  // Usage: NEXT_PUBLIC_AUTH_MOCK=true, optionally NEXT_PUBLIC_AUTH_MOCK_ROLE=admin
  if (process.env.NEXT_PUBLIC_AUTH_MOCK === "true") {
    const role = (process.env.NEXT_PUBLIC_AUTH_MOCK_ROLE ?? "user") as Role;
    const validRole: Role = role === "operator" || role === "admin" ? role : "user";
    accessToken = "mock-access-token";
    return {
      id: "mock-user",
      name: "Preview User",
      email: "preview@krishihut.test",
      role: validRole,
      image: undefined,
      isVerified: validRole !== "operator",
    };
  }

  try {
    const response = await fetch(`${API_URL}/api/auth/get-session`, {
      credentials: "include",
    });
    if (!response.ok) {
      clearAccessToken();
      return null;
    }

    const body = (await response.json().catch(() => null)) as {
      user?: {
        id?: unknown;
        name?: unknown;
        email?: unknown;
        role?: unknown;
        image?: unknown;
        isVerified?: unknown;
      };
    } | null;

    const user = body?.user;
    if (!user || typeof user.id !== "string") return null;

    const sessionUser: AuthUser = {
      id: user.id,
      name: typeof user.name === "string" ? user.name : "",
      email: typeof user.email === "string" ? user.email : "",
      role: user.role === "operator" || user.role === "admin" ? user.role : "user",
      image: typeof user.image === "string" ? user.image : undefined,
      isVerified: user.isVerified === true,
    };

    // Retrieve JWT after BetterAuth session is confirmed (docs/06 §2.2, docs/08 §2).
    await requestAccessToken();
    return sessionUser;
  } catch {
    clearAccessToken();
    return null;
  }
}

/** BetterAuth sign-out + discard the in-memory JWT (docs/08 §2). */
export async function logout(): Promise<void> {
  try {
    await fetch(`${API_URL}/api/auth/sign-out`, {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // The local JWT is discarded either way.
  }
  accessToken = null;
}

/** Body of `POST /api/auth/sign-up/email` (docs/06 §2.1). */
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  phone: string;
  district: string;
  /** Only `user` (Buyer) or `operator` — the server ignores anything else. */
  role: "user" | "operator";
  /** Required by the server when `role` is `operator`. */
  farmName?: string;
}

/** One field-level message from the API `errors` array. */
export interface FieldError {
  field: string;
  message: string;
}

export type RegisterResult =
  | { ok: true; message: string }
  | { ok: false; message: string; errors: FieldError[] };

/** Body of `POST /api/auth/sign-in/email` (docs/06 §2.1). */
export interface LoginInput {
  email: string;
  password: string;
}

export type LoginResult =
  | { ok: true; message: string }
  | { ok: false; message: string; errors: FieldError[] };

/** BetterAuth error code → the form field it belongs to (docs/06 §2.1). */
const FIELD_BY_CODE: Record<string, FieldError["field"]> = {
  MISSING_NAME: "name",
  INVALID_EMAIL: "email",
  USER_ALREADY_EXISTS: "email",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "email",
  INVALID_PASSWORD: "password",
  PASSWORD_TOO_SHORT: "password",
  PASSWORD_REQUIRES_UPPERCASE: "password",
  PASSWORD_REQUIRES_LOWERCASE: "password",
  INVALID_PHONE: "phone",
  DISTRICT_TOO_LONG: "district",
  FARM_NAME_REQUIRED: "farmName",
};

/** Friendlier messages for the codes above — other codes use BetterAuth's own message. */
const MESSAGE_BY_CODE: Record<string, string> = {
  MISSING_NAME: "Full name is required.",
  INVALID_EMAIL: "Enter a valid email address.",
  USER_ALREADY_EXISTS: "An account with this email already exists.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "An account with this email already exists.",
  INVALID_PASSWORD: "Password is required.",
  PASSWORD_TOO_SHORT: "Password must be at least 8 characters.",
  PASSWORD_REQUIRES_UPPERCASE: "Password must contain at least one uppercase letter.",
  PASSWORD_REQUIRES_LOWERCASE: "Password must contain at least one lowercase letter.",
  INVALID_PHONE: "Enter a valid phone number, e.g. 01712345678.",
  DISTRICT_TOO_LONG: "District name is too long.",
  FARM_NAME_REQUIRED: "Farm / group name is required for operators.",
  // Sign-in: BetterAuth answers 401 with this single code for a wrong email
  // or a wrong password, so it stays a toast instead of blaming one field.
  INVALID_EMAIL_OR_PASSWORD: "Email or password is incorrect.",
};

/** One failed auth call, in the documented `{ ok: false }` shape. */
type AuthFailure = { ok: false; message: string; errors: FieldError[] };

/** Maps BetterAuth's `{ code, message }` body onto the documented result shape. */
function toFailure(
  body: { code?: string; message?: string } | null,
  fallback: string,
): AuthFailure {
  const code = body?.code ?? "";
  const message = MESSAGE_BY_CODE[code] ?? body?.message ?? fallback;
  const field = FIELD_BY_CODE[code];
  return { ok: false, message, errors: field ? [{ field, message }] : [] };
}

/** Network or parse failure — the same wording for every auth call. */
function unreachable(): AuthFailure {
  return {
    ok: false,
    message: "Could not reach the server. Check your connection and try again.",
    errors: [],
  };
}

/**
 * Creates an account through BetterAuth (docs/06 §2.1). Always resolves —
 * a network failure comes back as `{ ok: false }` so the form can show an
 * error toast. BetterAuth's own error shape (`code`, `message`) is mapped
 * back into the documented `errors` array the form renders.
 */
export async function register(input: RegisterInput): Promise<RegisterResult> {
  try {
    const response = await fetch(`${API_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // BetterAuth sets its session cookie on this response (docs/08 §1).
      credentials: "include",
      body: JSON.stringify(input),
    });

    const body = (await response.json().catch(() => null)) as {
      code?: string;
      message?: string;
      user?: unknown;
    } | null;

    // Successful sign-up returns `{ token, user }` with HTTP 200.
    if (response.ok && body?.user) {
      return { ok: true, message: "Account created successfully." };
    }

    return toFailure(body, "Registration failed. Please try again.");
  } catch {
    return unreachable();
  }
}

/**
 * Signs in through BetterAuth (docs/06 §2.1). Always resolves — a network
 * failure comes back as `{ ok: false }` so the form can show an error toast.
 * Wrong credentials arrive as HTTP 401 `INVALID_EMAIL_OR_PASSWORD`.
 * The session cookie is set by the response (`credentials: "include"`).
 */
export async function login(input: LoginInput): Promise<LoginResult> {
  try {
    const response = await fetch(`${API_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // BetterAuth sets the session cookie on this response (docs/08 §1).
      credentials: "include",
      body: JSON.stringify(input),
    });

    const body = (await response.json().catch(() => null)) as {
      code?: string;
      message?: string;
      user?: unknown;
    } | null;

    // Successful sign-in returns `{ token, user }` with HTTP 200.
    if (response.ok && body?.user) {
      // Exchange BetterAuth session for JWT (kept in memory only).
      await requestAccessToken();
      return { ok: true, message: "Signed in successfully." };
    }

    return toFailure(body, "Sign-in failed. Please try again.");
  } catch {
    return unreachable();
  }
}

/**
 * Starts Google OAuth sign-in via BetterAuth (`POST /api/auth/sign-in/social`).
 * New Google accounts are created as Buyers (`role: "user"`) server-side.
 * Redirects the browser to Google on success; returns a failure object otherwise.
 */
export async function loginWithGoogle(callbackPath = "/dashboard/user"): Promise<AuthFailure | null> {
  try {
    const origin = window.location.origin;
    const safePath =
      callbackPath.startsWith("/") && !callbackPath.startsWith("//")
        ? callbackPath
        : "/dashboard/user";

    const response = await fetch(`${API_URL}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        provider: "google",
        callbackURL: `${origin}${safePath}`,
        errorCallbackURL: `${origin}/login?error=google`,
      }),
    });

    const body = (await response.json().catch(() => null)) as {
      code?: string;
      message?: string;
      url?: string;
      redirect?: boolean;
    } | null;

    if (response.ok && typeof body?.url === "string" && body.url) {
      window.location.href = body.url;
      return null;
    }

    return toFailure(body, "Could not start Google sign-in. Please try again.");
  } catch {
    return unreachable();
  }
}
