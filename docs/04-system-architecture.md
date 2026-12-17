# KrishiHut — System Architecture

**Document:** `04-system-architecture.md`
**Project:** KrishiHut — Farm-to-Home Harvest Pre-Order Platform
**Sources of truth:** `docs/01-project-overview.md`, `docs/02-requirements.md`, `docs/03-user-flows.md`

---

## 1. Architecture Overview

KrishiHut is a **two-tier web application** with a single-page-style frontend and one backend server:

- **Frontend:** Next.js (App Router) renders pages and talks to the backend through plain REST calls.
- **Backend:** One Express server (modular MVC) owns all business logic, validation, payments, AI calls, and database access.
- **Database:** One MongoDB database shared by BetterAuth (users/sessions) and the application data (crops, batches, orders, transactions).
- **External services:** SSLCommerz Sandbox (payments) and Google Gemini (AI), both called only from the Express server.

**Design principles:**

- One authentication flow for the entire application (BetterAuth → JWT → RBAC).
- The server is the single source of truth: all prices, totals, stock, and roles are validated server-side.
- No microservices, Redis, Docker, or message queues — simple, beginner-friendly, assignment-scoped.

```mermaid
flowchart LR
    U[User Browser] -->|fetch REST + Bearer JWT| E[Express API - TypeScript - Modular MVC]
    U -->|register / login / session cookie| B[BetterAuth]
    B --> M[(MongoDB / Mongoose)]
    E --> M
    E -->|initiate + validate payment| S[SSLCommerz Sandbox]
    S -->|IPN / callback| E
    E -->|POST /api/ai/chat| G[Google Gemini API]
    N[Next.js App Router] --> U
```

---

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router) + TypeScript |
| UI / Styling / Animation | ShadCn · Tailwind CSS · Motion (Framer Motion) |
| Backend | Node.js + Express.js + TypeScript (modular MVC) |
| Database | MongoDB + Mongoose |
| Authentication | BetterAuth + BetterAuth MongoDB Adapter |
| Authorization | JWT Bearer verification + RBAC middleware |
| Payment | SSLCommerz Sandbox (Stripe only as an instructor-approved fallback — never both) |
| AI | Google Gemini API (server-side key) |
| Currency | BDT (৳) only |

---

## 3. Frontend Architecture

- Next.js **App Router** structure: route groups per role (public pages, buyer, operator, admin areas).
- Pages are thin: they fetch data from the Express API with `fetch()` and render it with ShadCn/Tailwind components.
- Every data-driven view handles **loading, empty, error, and success** states.
- Role-based UI: navigation and buttons are shown/hidden by role, but **UI hiding is only cosmetic** — the API remains the enforcement point.
- API base URL and public config come from **environment variables** (e.g., `NEXT_PUBLIC_API_URL`). No secrets in frontend code.
- The frontend never calculates authoritative prices or totals; it only displays what the server returns and sends input (quantity, ids) to the server.

**Frontend responsibilities:**

1. Render pages responsively (desktop/tablet/mobile).
2. Collect user input and run friendly pre-validation (the server re-validates everything).
3. Hold the session (BetterAuth) and the JWT; attach `Authorization: Bearer <jwt>` to protected calls.
4. Redirect guests from protected pages to login.

---

## 4. Backend Architecture

Express + TypeScript organized as **modular MVC** — each feature is a self-contained module:

```
server/src/
├── config/          # env, DB connection
├── middleware/      # verifyToken, rbac, validate, errorHandler
├── modules/
│   ├── auth/        # BetterAuth integration, POST /auth/token
│   ├── users/       # profile, admin user management, verification
│   ├── crops/       # Admin crop CRUD + deactivation
│   ├── batches/     # harvest batch lifecycle
│   ├── orders/      # pre-orders, status workflows, dashboards stats
│   ├── payments/    # SSLCommerz initiation + callback handling
│   └── ai/          # POST /api/ai/chat → Gemini
└── server.ts        # app bootstrap
```

Each module contains (by convention):

| Layer | Responsibility |
|---|---|
| **Routes** | Define endpoints and which middleware applies. |
| **Controller** | Handle request/response: parse input, call service, return JSON. |
| **Service** | Business rules (validation, status transitions, stock math). |
| **Model** | Mongoose schema for the module's collection. |

**Request pipeline:**

`Route → verifyToken (JWT) → RBAC (role check) → validate input → controller → service → Mongoose model → JSON response`

**Cross-cutting rules:**

- One central error handler returns consistent JSON: `{ success, message, ... }` with proper HTTP status codes (ER-001).
- All business rules (BR-001–BR-015) live in services on the server.
- Secrets (JWT secret, BetterAuth secret, Gemini key, SSLCommerz credentials) live only in server environment variables.

---

## 5. Database Integration

- **Single MongoDB database** accessed through **Mongoose** models.
- **BetterAuth MongoDB Adapter** stores users and sessions in the same database, so authentication data and application data are consistent.

**Core collections (conceptual):**

| Collection | Purpose |
|---|---|
| `users` (BetterAuth) | Accounts: email, hashed password, role, profile fields, `isVerified`, active/deactivated flag. |
| `sessions` (BetterAuth) | BetterAuth session records used to verify logins. |
| `crops` | Master crop list: name, optional image, active flag. |
| `batches` | Harvest batches: crop ref, district, harvest date, total/available quantity, price/kg, `minOrderKg`, delivery charge, status, owning operator. |
| `orders` | Pre-orders: buyer ref, batch ref, quantity, server-calculated total, order status, payment status, timestamps. |
| `transactions` | Payment records for audit: SSLCommerz transaction id, amount (BDT), status. |

**Integrity rules enforced in the database layer / services:**

- Stock (`availableQuantity`) changes only in the payment-success path, exactly once.
- Order and batch status changes only through allowed transitions (DV-009).
- Referential checks: crop deletion blocked while referenced (BR-011); batch deletion blocked with confirmed orders (BR-007).

---

## 6. Authentication and Authorization Flow

**One authentication flow for the entire application.**

### 6.1 Registration & Login (BetterAuth)

1. Buyer/Operator registers via BetterAuth (email + password rules per FR-002); role is chosen at registration and stored on the user record.
2. BetterAuth creates/updates the user and session in MongoDB through its adapter.
3. Login issues a **BetterAuth session cookie** for the frontend origin.
4. Deactivated users are rejected at login (FR-005).

### 6.2 JWT Issuance — `POST /auth/token`

1. After login, the frontend calls Express **`POST /auth/token`** with the BetterAuth session cookie (cross-origin cookie sent with `credentials: 'include'`).
2. Express **verifies the session server-side using the same BetterAuth configuration** and the shared MongoDB session data — simply sharing the database does not verify sessions, so Express runs BetterAuth's verification logic with the same config/secrets.
3. Express reads the user's **current role from the database** — never from frontend-supplied data.
4. Express issues a **signed JWT** containing `userId`, `role`, and an expiry, using a server-side secret.

### 6.3 API Authorization (JWT + RBAC)

1. Protected requests send `Authorization: Bearer <jwt>`.
2. `verifyToken` middleware verifies the signature and expiry → 401 if invalid.
3. `rbac(...)` middleware checks the token's role against the allowed roles for that route → 403 if not allowed.
4. Route handlers additionally verify **ownership** (e.g., operator owns the batch, buyer owns the order).

### 6.4 Token & Secret Handling

- JWT secret, BetterAuth secret, and all API keys are **server-side environment variables only** — never shipped to the browser.
- The JWT carries only `userId`, `role`, and expiry; it is a short-lived access token, not a place for sensitive data.
- The frontend stores the JWT **securely** (e.g., in memory / an httpOnly cookie set by the app — not exposed to page scripts or URLs), sends it only in the `Authorization` header, and discards it on logout.
- The role is always re-read from the database when a JWT is issued; a role value sent by the frontend is never trusted.
- CORS on Express allows only the deployed frontend origin, with `credentials: true` so the session cookie works cross-origin for `POST /auth/token`.

```mermaid
sequenceDiagram
    participant F as Frontend (Next.js)
    participant B as BetterAuth
    participant E as Express API
    participant M as MongoDB

    F->>B: Register / Login (email + password)
    B->>M: Save user + session
    B-->>F: Session cookie
    F->>E: POST /auth/token (cookie, credentials include)
    E->>B: Verify session (same BetterAuth config)
    E->>M: Read current role from DB
    E-->>F: Signed JWT (userId, role, expiry)
    F->>E: Protected request + Authorization: Bearer JWT
    E->>E: verifyToken → RBAC → ownership check
    E-->>F: JSON response
```

---

## 7. Payment Integration Flow

SSLCommerz **Sandbox** only; all payment logic lives in the `payments` module on Express.

1. Buyer submits quantity → Express validates (BR-001, BR-002, DV-003), calculates the total server-side (quantity × price/kg + delivery charge, BDT), and creates the order `pending` / `unpaid`. **No stock deduction.**
2. Express initiates the payment with SSLCommerz server-side and returns the gateway URL; the frontend redirects the buyer to the sandbox checkout.
3. SSLCommerz sends the result back to Express (IPN/callback URL registered with the gateway).
4. Express validates the callback **server-side**: amount, currency (BDT), and transaction ID (DV-010), and looks up the order.
5. **Idempotency:** if the transaction was already processed, the callback is acknowledged and nothing changes (ER-004).
6. **Success:** order → `confirmed`, payment → `paid`, transaction record stored, **stock deducted exactly once** (BR-004).
7. **Failure/cancel:** order → `failed`, payment stays `unpaid`, **no stock change**. Buyer may retry via `POST /auth/token`-style flow on the same order: `failed → pending` (same order, no duplicate) until harvest date.
8. Batch cancellation path: confirmed/paid orders → `cancelled` + `refund_pending` (refund execution out of scope).
9. If the gateway is unreachable, the order simply stays `pending` / `unpaid` and can be retried later.

```mermaid
flowchart TD
    A[Buyer submits quantity] --> B[Express validates +<br/>calculates total server-side]
    B --> C[Order created: pending / unpaid<br/>stock NOT deducted]
    C --> D[Express initiates SSLCommerz Sandbox]
    D --> E[Buyer pays on gateway]
    E --> F[IPN / callback → Express]
    F --> G{Validate amount, currency,<br/>txid, idempotency}
    G -- Already processed --> H[Acknowledge - no change]
    G -- Success --> I[confirmed / paid<br/>stock deducted once]
    G -- Failed or cancelled --> J[failed / unpaid<br/>stock unchanged - retry until harvest date]
```

---

## 8. Gemini AI Integration

- Endpoint: **`POST /api/ai/chat`** inside the `modules/ai` module — all AI-related backend logic stays in this module.
- The frontend sends the user's message; Express verifies the JWT and requires **any logged-in role** (Buyer, Operator, Admin). Guests are rejected with a friendly 401 (the UI shows the inline "Please log in to chat" prompt).
- Express calls the **Google Gemini API** with the key stored in Express environment variables; the key is **never exposed to the frontend**.
- Prompts are scoped to agricultural and platform-related questions.
- Conversation history and rate limiting are **not implemented** (to be decided later / out of current scope).
- The AI page itself is public (view only); only sending messages requires authentication.

```mermaid
flowchart LR
    F[Frontend AI page] -->|POST /api/ai/chat + Bearer JWT| E[Express modules/ai]
    E -->|API key from env| G[Google Gemini API]
    G --> E --> F[JSON response]
```

---

## 9. Frontend-Backend Communication

- The Next.js frontend calls the Express REST API **directly** with `fetch()` — no Next.js proxy layer.
- **Public endpoints** (batch browsing, crop list for display) need no token.
- **Protected endpoints** require `Authorization: Bearer <jwt>`.
- **Session-dependent endpoint** (`POST /auth/token`) sends the BetterAuth cookie with `credentials: 'include'`.
- **CORS:** Express allows only the deployed frontend origin, `credentials: true`.
- **Configuration:** API base URL in `NEXT_PUBLIC_API_URL`; all secrets (JWT secret, BetterAuth secret, Gemini key, SSLCommerz credentials) in server-side env vars of Express. Database URI in env vars for both services.
- **Conventions:** JSON request/response bodies; consistent error shape `{ success, message }` with HTTP status codes; validation errors include field messages.
- **Payment callbacks** (SSLCommerz → Express) and **Gemini calls** (Express → Gemini) are server-to-server and never go through the browser.

---

## 10. Architecture Diagram

```mermaid
flowchart TB
    subgraph Browser
        U[User]
        N[Next.js App Router + TypeScript<br/>ShadCn · Tailwind · Motion]
        U --> N
    end

    subgraph Express["Express API (TypeScript · Modular MVC)"]
        MW[Middleware<br/>verifyToken · rbac · validate · errorHandler]
        AUTH[modules/auth<br/>POST /auth/token]
        USR[modules/users]
        CRP[modules/crops]
        BAT[modules/batches]
        ORD[modules/orders]
        PAY[modules/payments]
        AI[modules/ai<br/>POST /api/ai/chat]
        MW --> AUTH & USR & CRP & BAT & ORD & PAY & AI
    end

    N -->|fetch: public endpoints| MW
    N -->|fetch + Authorization Bearer JWT| MW
    N -->|BetterAuth register/login/session| BA[BetterAuth<br/>MongoDB Adapter]
    BA --> DB[(MongoDB / Mongoose)]
    N -->|POST /auth/token + session cookie| AUTH
    AUTH -->|verify session + read role| DB
    AUTH -->|signed JWT| N
    MW --> DB
    PAY -->|initiate sandbox payment| SC[SSLCommerz Sandbox]
    SC -->|IPN / callback| PAY
    AI -->|server-held API key| GM[Google Gemini API]
```

---

*End of document — derived from `docs/01-project-overview.md`, `docs/02-requirements.md`, `docs/03-user-flows.md`, and approved architecture decisions (BetterAuth session verification via shared configuration, `POST /auth/token` endpoint, secure JWT handling).*
