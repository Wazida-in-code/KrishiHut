# KrishiHut — Security Design

**Document:** `08-security-design.md`
**Project:** KrishiHut — Farm-to-Home Harvest Pre-Order Platform
**Sources of truth:** `docs/01`–`docs/07`

> Practical, assignment-scoped security design. Every control below follows decisions already approved in the existing documentation — no advanced security infrastructure is added.

---

## 1. Authentication

- **BetterAuth** (with MongoDB adapter) handles registration, login, logout, and session management through its built-in endpoints — the frontend talks to BetterAuth directly at `${NEXT_PUBLIC_API_URL}/api/auth/*` (Express mounts the BetterAuth handler on that sub-path; no custom auth routes exist).
- **Credentials:** valid, unique email + password with rules enforced by BetterAuth: **≥ 8 characters, ≥ 1 uppercase, ≥ 1 lowercase**. The minimum length uses BetterAuth's `emailAndPassword.minPasswordLength`; the two case rules run inside BetterAuth's own `hooks.before` pipeline (the installed version has no built-in case option) — both execute server-side before any user is created.
- **Password storage:** hashed by BetterAuth — plaintext passwords are never stored, logged, or returned by any API.
- **Sessions:** BetterAuth issues a session cookie for the frontend origin; session records live in MongoDB (`sessions`).
- **Role assignment:** the stored `role` is decided server-side in BetterAuth's `databaseHooks.user.create.before` — public registration only ever writes `user` or `operator` (a client-submitted `admin` is stored as `user`), `isVerified`/`isActive` are forced to their defaults, and `farmName` is required for Operators only.
- **Deactivated accounts** (`isActive: false`) are rejected at login with an "Account deactivated" message.
- **No guest checkout:** buyers must be logged in to place orders.
- **Admin registration is not public** (see §5).

---

## 2. JWT

**Issuance — `POST /auth/token` (the only token endpoint):**

1. Frontend sends the BetterAuth session cookie (`credentials: 'include'`).
2. Express **verifies the session server-side using the same BetterAuth configuration** and shared MongoDB session data (merely sharing the database does not verify sessions).
3. Express reads the user's **current role from the database** — never from frontend input.
4. Express returns a signed JWT containing only `userId`, `role`, and expiry — **1 hour** (`expiresIn: 3600`), signed with a server-side secret.

**Verification:**

- Every protected API request sends `Authorization: Bearer <jwt>`.
- The `verifyToken` middleware validates the **signature and expiry** on each request → `401` if invalid or expired.
- Secrets (JWT secret, BetterAuth secret) exist only in server environment variables.

**Secure frontend handling:**

- The JWT is kept **in memory** (a JS variable / app state) and sent through the `Authorization: Bearer` header only.
- **Never stored in `localStorage`** (readable by any script → XSS risk).
- **Not stored in an httpOnly cookie** — JavaScript cannot read an httpOnly cookie to attach the Bearer header, which is required for this approach.
- Never placed in URLs, logs, or rendered page content; discarded on logout.
- The token carries no sensitive data — only identity (`userId`), `role`, and expiry.

---

## 3. Authorization (RBAC)

- Exactly **three roles**: `user` (Buyer), `operator`, `admin`. One role per account; users cannot self-change roles.
- Express enforces access in layers on every protected route:

  `verifyToken (JWT valid?) → rbac(allowed roles) → ownership check → controller`

- **Role checks:** e.g., order creation requires `user`; batch creation requires `operator`; crop/user management requires `admin`. Wrong role → `403`.
- **Ownership checks:** buyers access only their **own** orders; operators only their **own** batches and related orders; Admin accesses everything.
- **UI hiding is cosmetic only** — showing/hiding buttons in the frontend is never the security boundary; the API is.
- The role used for authorization comes from the **verified JWT** (which was issued from the database role) — a role supplied by the client in a request body or header is ignored.

---

## 4. Operator Verification

- Operators register with `isVerified: false`.
- **Unverified operators cannot create batches** — enforced in **both the UI and the API** (`403`).
- Only the **Admin** can set `isVerified` (approve/reject); the field is rejected in user profile updates.
- Verification state is read from the database at the time of each protected action — a stale or forged client value has no effect.

---

## 5. Admin Protection

- **No public Admin registration** — Admin accounts are created through a trusted method only.
- Only Admin can: change `role`, change `isVerified`, and deactivate/activate accounts (`isActive`).
- Profile endpoints (`PATCH /api/profile`) accept only `name`, `phone`, `district`, `address`, `farmName` — `role`, `isVerified`, `isActive` are rejected (`403`/ignored).
- Admin-only routes (`/api/admin/*`, crop CRUD) sit behind `rbac(['admin'])`.
- API responses never include password hashes or internal auth data.

---

## 6. Server-Side Validation

- **All critical inputs are validated on the server** — frontend validation is friendly UX only and is always re-checked:

| Area | Server-side checks |
|---|---|
| Auth inputs | Email format/unique, password rules (BetterAuth) |
| Orders | Batch `open` + harvest date not passed; quantity is a **positive whole number** ≥ `minOrderKg` ≤ `availableQuantityKg` |
| Prices/totals | **Client-calculated prices and totals are never trusted** — `totalAmountBdt` computed server-side from stored snapshots |
| Roles | Read from DB at JWT issuance; client role values ignored |
| Batches | Future harvest date, positive values, `minOrderKg ≤ total`, active crop reference, quantity ≥ sold |
| Status changes | Whitelisted transitions only (orders + batches); invalid → `400` |
| Profile | Non-empty, length-limited strings; protected fields excluded |

- Validation failures return **field-level messages** (`400`) so users see exactly what is invalid.
- Referential guards: crop deletion blocked if referenced; batch deletion blocked with confirmed orders.

---

## 7. Payment Security

- **SSLCommerz Sandbox only** (BDT); Stripe only as an instructor-approved fallback — never both; no live payments.
- **IPN (`POST /api/payments/ipn`) is the only mechanism** that confirms a payment and deducts stock. It is validated **server-side**: amount, currency (`BDT`), and transaction ID must match the stored attempt/order.
- **Browser redirects** (`/success`, `/fail`, `/cancel`) only redirect the user to the frontend result page — they **never** mark an order as paid or write any payment state. The frontend reads order status from Express.
- **Transaction ID uniqueness:** unique sparse index on `payments.transactionId` — a replayed callback cannot create a second success record.
- **Idempotency:** an already-processed IPN is acknowledged with **no changes** — no duplicate payment records, **no double stock deduction**.
- **Atomic stock deduction:** `findOneAndUpdate` with condition `availableQuantityKg ≥ quantityKg` + `$inc` — check and decrement happen atomically, so concurrent payments can never oversell.
- Stock is deducted **only after successful validation** — never on order creation, pending, or failed payments.
- Payment retries create a **new payment attempt record** for the **same order** — no duplicate orders.

---

## 8. Environment Secrets

| Secret | Where it lives |
|---|---|
| JWT secret | Express `.env` (server-side) |
| BetterAuth secret | Server-side `.env` |
| MongoDB connection URI | Server-side `.env` (both services) |
| SSLCommerz store/credentials | Express `.env` |
| Google Gemini API key | Express `.env` |

**Rules:**

- `.env` files are **git-ignored** and never committed.
- The frontend only exposes non-sensitive public config (e.g., `NEXT_PUBLIC_API_URL`).
- **No secret ever appears in an API response**, error message, or client-side bundle.
- Keys are read from environment variables at startup — never hardcoded.

---

## 9. CORS

- Express **allows only the configured frontend origin** (the deployed Next.js URL) — no wildcard (`*`) origins.
- `credentials: true` is enabled so the BetterAuth session cookie works cross-origin for `POST /auth/token`.
- Allowed methods/headers limited to what the API uses (`GET/POST/PATCH/DELETE`, `Content-Type`, `Authorization`).
- CORS is a browser convenience layer — every API route still enforces JWT + RBAC regardless of origin.

---

## 10. AI Security

- Gemini is called **only from Express** (`POST /api/ai/chat`, `modules/ai`) — never directly from the browser.
- The **Gemini API key stays in Express environment variables** and is never sent to the frontend or returned in any response.
- Chat requires a valid JWT — any logged-in role (`user`, `operator`, `admin`); guests receive `401` (UI shows the inline login prompt).
- Prompts are scoped to agricultural/platform questions.
- Conversation history storage and rate limiting are out of current scope.

---

## 11. Deployment Security Baseline

- The deployed **frontend and backend are served over HTTPS** — a basic deployment requirement for protecting session cookies, JWTs, and payment traffic in transit.
- Environment differences (dev/sandbox vs. deployed) are handled through environment variables only.

## 12. Explicitly Out of Scope

Per approved project decisions:

- No dedicated login/registration **rate limiting**.
- No OAuth/Google sign-in.
- No advanced hardening (WAF, intrusion detection, key rotation tooling, secret managers).
- No notification or refund-processing attack surfaces (features do not exist).

---

*End of document — security controls derived strictly from `docs/01`–`docs/07`; no new roles, collections, APIs, or technologies introduced.*
