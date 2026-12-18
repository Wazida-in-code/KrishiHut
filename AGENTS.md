# AGENTS.md — KrishiHut

Guidance for AI coding agents working in this repository. **`docs/01`–`docs/09` are the source of truth.** If anything here conflicts with the docs, the docs win and this file should be updated to match. Never invent features, fields, endpoints, or roles that the docs do not approve.

---

## 1. Project Purpose

KrishiHut is a **Farm-to-Home Harvest Pre-Order Platform** for Bangladesh. Verified farmer groups (Operators) publish upcoming harvest batches (crop, quantity, harvest date, district, price/kg, min order kg, flat delivery charge); Buyers pre-order in whole kilograms before the harvest and pay online via **SSLCommerz Sandbox**.

- Academic full-stack assignment — follow the requirements and marking criteria in `docs/01`–`docs/02`.
- Delivery scheduling, logistics, notifications, and real refund processing are **out of scope**.
- All amounts are **BDT (৳)** only; no multi-currency support.

## 2. Technology Stack (fixed — do not substitute)

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router) + **TypeScript** |
| UI / Styling / Animation | ShadCn · Tailwind CSS · Motion (Framer Motion) |
| Backend | Node.js + Express.js + **TypeScript** (modular MVC) |
| Database | MongoDB + Mongoose |
| Authentication | BetterAuth + MongoDB adapter |
| Authorization | JWT Bearer + RBAC middleware |
| Payment | SSLCommerz **Sandbox** (Stripe only as an instructor-approved fallback — **never both**) |
| AI | Google Gemini API (server-side key) |

- Both sides use TypeScript; do not mix in JavaScript.
- **Ask before installing any package or changing the architecture.** Prefer no new dependencies.

## 3. Architecture

Two-tier app: Next.js frontend (`web/`) calls one Express REST API (`api/`) directly with `fetch()` — no Next.js proxy, no microservices, Redis, Docker, or message queues.

**Required repository structure — follow exactly. Do not create alternative root folders such as `client/` or `server/`.**

```
KrishiHut/
├── AGENTS.md          # root project instructions (keep at root)
├── .gitignore         # root (keep at root)
├── docs/              # docs/01–09 — source of truth
├── api/               # Express.js + TypeScript backend
│   └── src/
│       └── api/       # backend source (modular MVC tree below)
└── web/               # Next.js App Router + TypeScript frontend
    ├── public/
    └── src/
```

Backend source tree (at `api/src/api/`):

```
api/src/api/
├── config/          # env, DB connection
├── middleware/      # verifyToken, rbac, validate, errorHandler
├── modules/
│   ├── auth/        # BetterAuth integration, POST /auth/token
│   ├── users/       # profile, admin user management, verification
│   ├── crops/       # Admin crop CRUD + deactivation
│   ├── batches/     # harvest batch lifecycle
│   ├── orders/      # pre-orders, status workflows, dashboard stats
│   ├── payments/    # SSLCommerz initiation + callback handling
│   └── ai/          # POST /api/ai/chat → Gemini
└── server.ts        # app bootstrap
```

Each module: **Routes → Controller (parse/respond) → Service (business rules) → Model (Mongoose schema)**.

Request pipeline: `Route → verifyToken (JWT) → rbac(roles) → validate input → controller → service → model → JSON`.

Frontend pages are thin: `fetch()` + ShadCn/Tailwind rendering, with **loading, empty, error, and success** states on every data-driven view. Role-based UI hiding is **cosmetic only** — the API is the enforcement point.

### Coding conventions

- Prefer simple, readable, **beginner-friendly** TypeScript.
- Avoid unnecessary packages, files, abstractions, and infrastructure (NFR-008).
- One central error handler; consistent shapes everywhere:
  - Success: `{ "success": true, "message": "...", "data": ... }`
  - Error: `{ "success": false, "message": "...", "errors": [...] }` (field-level messages for validation)
- Status codes: `200 · 201 · 400 · 401 · 403 · 404 · 409 · 502 · 500`.
- Pagination: `page` (default 1), `limit` (batches: 12); lists return `{ items, page, totalPages, total }`.
- Config via environment variables; API base URL in `NEXT_PUBLIC_API_URL`.

## 4. Three User Roles (exact — only these three)

| Role (DB value) | Description |
|---|---|
| **Buyer** (`user`) | Browses/searches batches, places pre-orders (whole kg), pays via SSLCommerz, views own orders/payments, uses the AI assistant. |
| **Operator** (`operator`) | Farmer group. Registers **unverified**; after Admin verification creates/edits (`open` only)/deletes/cancels batches, views orders for own batches, updates status. |
| **Admin** (`admin`) | Crop CRUD, verify/reject operators, manage users (deactivate/activate, change role), monitor all batches/transactions, platform analytics. Created via a **trusted method — no public Admin registration**. |

Universal role rules:
- Exactly one role per account, chosen at registration; users cannot self-change roles; only Admin can.
- Users can never edit `role`, `isVerified`, or `isActive`. Profile updates accept only `name`, `phone`, `district`, `address`; `farmName` may be edited **by Operators only** — Buyers cannot edit it.
- Buyers see only their own orders; Operators only their own batches/orders; Admin sees everything.
- Admin accounts are seeded (trusted admin account in seed script).

## 5. Business Rules (enforce **server-side** — cite from `docs/07`)

### Roles & verification (UR, OV)
- Passwords: ≥ 8 chars, ≥ 1 uppercase, ≥ 1 lowercase (BetterAuth).
- Deactivated users (`isActive: false`) cannot log in; their data stays unchanged.
- Operators register `isVerified: false`; unverified operators cannot create batches (`403`, UI + API). Only Admin sets `isVerified`; rejection stores no reason; no re-application mechanism.

### Crops (CM)
- Admin-only CRUD; fields are only `name` + optional `imageUrl` (no category/description).
- Crop referenced by any batch **cannot be deleted** (`409`) — deactivate instead (`isActive: false`).
- Only **active** crops are selectable for new batches; existing batches unaffected.

### Batches (HB, BS)
- Required fields: `cropId`, `district`, `harvestDate`, `totalQuantityKg`, `pricePerKgBdt`, `minOrderKg`, `deliveryChargeBdt`.
- `harvestDate` must be a valid **future** date at creation; all values positive; `minOrderKg ≤ totalQuantityKg`; delivery charge may be 0.
- On creation: `availableQuantityKg = totalQuantityKg`, `status = 'open'`, `operatorId` from token.
- Edit **only while `open`** and **owner only**; `totalQuantityKg` can never drop below sold (`total − available`) → `409`.
- Transitions (whitelist): `open → dispatched → delivered`, `open → cancelled`; `delivered` and `cancelled` are **final**; others → `400`.
- On dispatch: batch's `confirmed` orders → `dispatched`. On deliver: `dispatched` orders → `delivered`.
- Delete only with **zero confirmed orders**; otherwise cancellation is required (`409`).
- **Sold Out is a display condition** (`availableQuantityKg === 0`), never a status value.
- Public listing returns only `open`, unexpired batches; sold-out batches remain visible with `soldOut: true`.

### Orders (OR)
- Only authenticated Buyers (`role: 'user'`) create orders; guests `401`, other roles `403`.
- Batch must be `open` and harvest date not passed.
- `quantityKg`: positive **whole number**, ≥ `minOrderKg`, ≤ `availableQuantityKg` — validated on the server; invalid → `400`, sold out → `409`.
- Total computed **only on the server**: `totalAmountBdt = quantityKg × pricePerKgSnapshot + deliveryChargeSnapshot`. Client prices/totals are never trusted.
- Price snapshots are stored at creation and **never change**, even if the batch is later edited.
- New orders start `pending` / `unpaid`; **no stock deduction at creation**.
- Order transitions (whitelist): `pending → confirmed → dispatched → delivered`, `pending → failed`, `confirmed → cancelled`, retry `failed → pending`.
- Order status and payment status are tracked **separately**.
- Buyers **cannot** cancel a confirmed/paid order or trigger refunds — no such UI/API exists.
- Abandoned pending orders remain forever; no expiry/cleanup; they never reserve stock.
- Payment retry (`POST /api/orders/:id/pay`) reuses the **same order** (new `payments` record) until harvest date; blocked if already paid or past harvest date (`409`).

### Payments & stock (PR, SK)
- SSLCommerz **Sandbox only**, BDT only.
- One `payments` record **per attempt**; the callback updates that same record.
- **IPN (`POST /api/payments/ipn`) is the only authoritative path** that confirms payment and deducts stock. Browser redirects (`/success`, `/fail`, `/cancel`) only redirect — they **never write payment state**.
- IPN validated server-side: amount, currency (`BDT`), transaction ID must match the stored attempt/order.
- **Idempotency:** duplicate IPN acknowledged with **no changes** — unique sparse index on `payments.transactionId` guards it.
- Stock deduction happens exactly once, atomically, only inside the validated IPN success handler:
  `findOneAndUpdate({ _id, status: 'open', availableQuantityKg: { $gte: qty } }, { $inc: { availableQuantityKg: -qty } })`
  No match → payment is **not** confirmed. Sold quantity is always derived (`total − available`), never stored.
- Failed/cancelled payment → payment attempt record becomes `failed`/`cancelled`; order **status** becomes `failed`; order **paymentStatus** remains `unpaid`; **stock unchanged**.
- Gateway unreachable → order stays `pending`/`unpaid`, retry later (`502`).
- Batch cancel does **not** restore stock (SK-08).

### Batch cancellation & refunds (BC)
- Only while `open`, owner only.
- `confirmed` + paid orders → `cancelled` + `refund_pending`.
- `pending`/`unpaid` and `failed` orders → `cancelled` (never paid; payment status stays `unpaid`).
- Only that batch's orders are affected. **Actual refund processing is out of scope** — `refund_pending` is a tracked status only.

### Dashboards (DB-01, DB-02)
- Figures use **stored order price snapshots** and orders with `paymentStatus: 'paid'` — never current batch prices.
- `unpaid` and `refund_pending` are excluded from spending/revenue totals.
- Buyer "next upcoming harvest" = earliest upcoming harvest among the buyer's **own active orders** (confirmed/dispatched), not platform-wide batches.
- Operator revenue = success payments on own orders **minus** `refund_pending`. Admin revenue = all success payments; top farmer groups ranked by success-payment revenue.
- Charts group by **crop name**.

### AI assistant
- `POST /api/ai/chat` requires a valid JWT (**any** logged-in role); guests get `401` and an inline "Please log in to chat" prompt (no auto-redirect).
- The AI **page** is public (view only).
- Prompts scoped to agricultural/platform questions. Conversation history and AI rate limiting are **undecided** — do not treat them as approved out-of-scope decisions; ask before implementing or excluding them.

## 6. Database Constraints

**Exactly five collections:** `users`, `crops`, `batches`, `orders`, `payments`. (BetterAuth also stores sessions internally; do not create a duplicate users collection — extend the BetterAuth `users` document with role/profile fields.)

Key field rules:
- `users`: `role: 'user' | 'operator' | 'admin'` (default `'user'`), `isVerified` (default `false`, Admin-controlled), `isActive` (default `true`), `farmName` (operators), unique `email`, hashed password (never plaintext).
- `crops`: `name` (required), `imageUrl?`, `isActive` (default `true`).
- `batches`: `status: 'open' | 'dispatched' | 'delivered' | 'cancelled'`; `availableQuantityKg` decremented only on payment success; sold quantity derived, never stored.
- `orders`: `status: 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'failed' | 'cancelled'`; `paymentStatus: 'unpaid' | 'paid' | 'refund_pending'`; immutable `pricePerKgSnapshot`, `deliveryChargeSnapshot`, `totalAmountBdt`.
- `payments`: `status: 'pending' | 'success' | 'failed' | 'cancelled'`; `currency: 'BDT'`; one record per attempt.

Indexes (per `docs/05` §5) must be created — especially the **unique sparse `payments.transactionId`** idempotency guard, `{ status, harvestDate }` on batches, `{ buyerId, createdAt }` and `{ batchId, status }` on orders.

> Note: `docs/04` §5 mentions a `transactions` collection conceptually; `docs/05`–`docs/07` define the authoritative five-collection design using `payments` (the admin endpoint `GET /api/admin/transactions` reads `payments` records). Follow `docs/05`.

## 7. API Constraints

- All resource routes use the `/api` prefix; `POST /auth/token` is the only token endpoint.
- Protected routes: `Authorization: Bearer <jwt>`; `POST /auth/token` uses the BetterAuth session cookie with `credentials: 'include'`.
- Server-side search/filter/sort/pagination on list endpoints (`search`, `crop`, `district`, `sort = harvestDate | priceAsc | priceDesc`, `page`, `limit = 12`).
- Order creation and first payment initiation happen in **one call** (`POST /api/orders`).
- Browser payment redirects never write payment state; the frontend reads order status from Express.
- No secret ever appears in a response, error, or client bundle.
- Exact endpoint contracts, request bodies, and error codes: **`docs/06`**. Do not add, rename, or reshape endpoints without updating the docs first.

## 8. Security Requirements

- **BetterAuth** handles registration/login/sessions; passwords hashed by BetterAuth; deactivated users rejected at login.
- **JWT:** issued only by `POST /auth/token` after Express verifies the BetterAuth session with the **same BetterAuth configuration** and reads the **current role from the database**. Contains only `userId`, `role`, expiry (**1 hour**).
- **Frontend JWT handling:** kept **in memory** and sent via `Authorization: Bearer` only — **never in `localStorage`**, never in URLs/logs/page content, discarded on logout.
- **RBAC layers:** `verifyToken → rbac(allowed roles) → ownership check → controller`. UI hiding is cosmetic; the API is the boundary.
- **Secrets** (JWT secret, BetterAuth secret, MongoDB URI, SSLCommerz credentials, Gemini key) live only in server-side `.env` files — **git-ignored, never committed, never hardcoded, never returned**.
- **CORS:** only the configured frontend origin (no wildcard), `credentials: true`, limited methods/headers.
- **Gemini:** called only from Express; key server-side only.
- **HTTPS** required for deployed frontend and backend.
- Explicitly out of scope (do not add): rate limiting, OAuth, guest checkout, advanced hardening.

## 9. Beginner-Friendly Coding Preferences

- Plain, readable TypeScript; clear names; small functions; avoid clever abstractions and heavy design patterns.
- Prefer the simplest implementation that satisfies the documented rule.
- No unnecessary packages, files, folders, or abstractions — if a file or dependency is not needed for an approved requirement, do not create it.
- Keep business rules in **services**; keep routes thin; keep validation server-side.
- Use the documented error/response shapes rather than inventing new ones.

## 10. Rules for Making Changes Safely

1. **One requested task at a time.** Complete and verify it before starting another.
2. **Treat `docs/01`–`docs/09` as the source of truth.** Never invent features or change approved decisions. If a change would alter an approved decision, **ask first** and update the relevant doc.
3. **Ask before installing packages or changing architecture** (folder structure, auth flow, payment flow, collection design).
4. **Never modify unrelated files.** Touch only what the task requires; preserve existing style, naming, and structure.
5. Prefer simple, readable TypeScript; avoid unnecessary packages, files, and abstractions.
6. **Run relevant checks after implementation** — TypeScript compile/typecheck, lint, and any tests or targeted manual verification applicable to the change (e.g., RBAC, status transitions, stock integrity for payment changes). State which checks you ran.
7. **Explain changed files and test results** in your final response: what was modified, why, and what verification passed or failed.
8. Do not weaken or bypass business rules, RBAC, validation, or payment/stock integrity to make a feature "work".
9. Keep responses scoped: if a request implies out-of-scope features (notifications, refunds execution, logistics, multi-language, OAuth, rate limiting), point to the docs and ask before proceeding.
