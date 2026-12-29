import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { db } from "../../config/db.ts";

/**
 * BetterAuth configuration (docs/08 §1).
 *
 * BetterAuth handles registration, login, logout, sessions and password
 * hashing through its built-in endpoints. Express mounts them at
 * `/api/auth` in `src/app.ts` — there is no custom registration
 * controller or service anywhere in this project.
 */

/** The browser origins allowed to call BetterAuth (docs/08 §9 CORS). */
const allowedOrigins = [
  "http://localhost:3000",
  "https://krishihut.vercel.app",
];

/** The phone rule the registration form already uses (docs/06 §2.1). */
const PHONE_PATTERN = /^\+?[0-9][0-9 -]{6,19}$/;

/** Base URL of the Express server BetterAuth runs on. */
const baseURL =
  process.env.BETTER_AUTH_URL ||
  process.env.SERVER_HOST_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:5000");

/** Google OAuth credentials (server-side only). */
const googleClientId = process.env.BETTER_AUTH_GOOGLE_CLIENT?.trim() || "";
const googleClientSecret = process.env.BETTER_AUTH_GOOGLE_SECRET?.trim() || "";

/**
 * Deployed frontend and API live on separate origins (vercel.app is on the
 * Public Suffix List), so browsers treat API calls as cross-site. In
 * production HTTPS, cookies use SameSite=None + Secure (without Partitioned,
 * which breaks top-level OAuth callback redirects between web and api origins).
 */
const isProduction =
  process.env.NODE_ENV === "production" ||
  process.env.VERCEL === "1" ||
  baseURL.startsWith("https://");

const auth = betterAuth({
  // Base URL of the Express server BetterAuth runs on. The secret is read
  // from BETTER_AUTH_SECRET in the server-side .env (docs/08 §8).
  baseURL,

  // Only the trusted frontend origins may talk to BetterAuth (docs/08 §9).
  trustedOrigins: allowedOrigins,

  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        },
      }
    : {}),

  advanced: {
    useSecureCookies: isProduction,
    defaultCookieAttributes: isProduction
      ? {
          sameSite: "none",
          secure: true,
          httpOnly: true,
          path: "/",
        }
      : {
          sameSite: "lax",
          secure: false,
          httpOnly: true,
          path: "/",
        },
  },

  // Email + password authentication (docs/08 §1). BetterAuth hashes the
  // password (scrypt by default) and manages sessions in MongoDB.
  emailAndPassword: {
    enabled: true,
    // "≥ 8 characters" enforced by BetterAuth itself (docs/07 UR-03).
    minPasswordLength: 8,
  },

  // `usePlural: true` keeps BetterAuth on the `users` / `sessions` /
  // `accounts` / `verifications` collections that docs/04 §5 and docs/05
  // describe — the application shares the `users` collection instead of
  // creating a second one (AGENTS.md §6). The adapter also creates and
  // maintains the indexes on these collections itself (docs/05 §5).
  database: mongodbAdapter(db, { usePlural: true }),

  // Profile fields stored on the BetterAuth `users` document (docs/05 §3.1).
  user: {
    additionalFields: {
      // Chosen at registration, then sanitized server-side in
      // `databaseHooks` below — a client can never create an `admin`
      // (docs/06 §2.1). `index: true` backs the docs/05 §5 role index.
      role: { type: "string", required: true, defaultValue: "user", index: true },
      phone: { type: "string", required: false },
      district: { type: "string", required: false },
      address: { type: "string", required: false },
      // Operators only — dropped for buyers in `databaseHooks` below.
      farmName: { type: "string", required: false },
      // `input: false` — it can never be set from a request body;
      // the default below always wins (docs/08 §4–§5).
      isVerified: { type: "boolean", required: true, defaultValue: false, input: false },
    },
  },

  /**
   * Sign-up rules that need the plain request body (docs/08 §6).
   * BetterAuth runs this before a registration is processed, so nothing
   * is stored when one of these fails.
   */
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") return;

      const body = (ctx.body ?? {}) as Record<string, unknown>;

      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name) {
        throw APIError.from("BAD_REQUEST", {
          code: "MISSING_NAME",
          message: "Full name is required.",
        });
      }

      // The minimum length is enforced by BetterAuth (minPasswordLength);
      // the two case rules are checked here because BetterAuth has no
      // built-in option for them (docs/07 UR-03).
      const password = typeof body.password === "string" ? body.password : "";
      if (password.length < 8) {
        throw APIError.from("BAD_REQUEST", {
          code: "PASSWORD_TOO_SHORT",
          message: "Password must be at least 8 characters.",
        });
      }
      if (!/[A-Z]/.test(password)) {
        throw APIError.from("BAD_REQUEST", {
          code: "PASSWORD_REQUIRES_UPPERCASE",
          message: "Password must contain at least one uppercase letter.",
        });
      }
      if (!/[a-z]/.test(password)) {
        throw APIError.from("BAD_REQUEST", {
          code: "PASSWORD_REQUIRES_LOWERCASE",
          message: "Password must contain at least one lowercase letter.",
        });
      }

      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      if (phone && !PHONE_PATTERN.test(phone)) {
        throw APIError.from("BAD_REQUEST", {
          code: "INVALID_PHONE",
          message: "Enter a valid phone number, e.g. 01712345678.",
        });
      }

      const district = typeof body.district === "string" ? body.district : "";
      if (district.length > 40) {
        throw APIError.from("BAD_REQUEST", {
          code: "DISTRICT_TOO_LONG",
          message: "District name is too long.",
        });
      }
    }),
  },

  /**
   * Server-side account rules for every user creation (docs/06 §2.1,
   * docs/08 §5): the stored role is decided here — a client-submitted
   * role is only a request, never the saved value.
   */
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          // Public registration may only ever produce `user` or `operator` —
          // anything that is not exactly `operator` (including `admin`) is
          // stored as `user`.
          const role = user.role === "operator" ? "operator" : "user";
          const farmName = typeof user.farmName === "string" ? user.farmName.trim() : "";

          if (role === "operator" && !farmName) {
            throw APIError.from("BAD_REQUEST", {
              code: "FARM_NAME_REQUIRED",
              message: "Farm / group name is required for operators.",
            });
          }

          // BetterAuth types hook data loosely (`Record<string, any>`), so
          // profile fields stay addressable while we normalize them.
          const data: Record<string, any> = { ...user, role, isVerified: false };

          // Profile strings are stored trimmed; anything else is dropped.
          for (const field of ["phone", "district", "address"]) {
            const value = data[field];
            if (typeof value === "string" && value.trim()) data[field] = value.trim();
            else delete data[field];
          }

          // farmName belongs to Operators only (docs/05 §3.1).
          if (role === "operator") data.farmName = farmName;
          else delete data.farmName;

          return { data };
        },
      },
    },
  },
});

export default auth;
