# KrishiHut — Implementation Roadmap

**Document:** `09-implementation-roadmap.md`
**Project:** KrishiHut — Farm-to-Home Harvest Pre-Order Platform
**Sources of truth:** `docs/01-project-overview.md` … `docs/08-security-design.md`

> Step-by-step development plan derived strictly from the approved documentation. No new features, technologies, collections, or APIs are introduced. Frontend pages are developed **incrementally alongside** the backend phases; Phase 13 covers integration polish, responsiveness, and unified states.

---

## Dependency Overview

```mermaid
flowchart LR
    P1[1. Setup] --> P2[2. Backend foundation]
    P2 --> P3[3. BetterAuth + JWT]
    P3 --> P4[4. Profiles + RBAC]
    P4 --> P5[5. Crops + Verification]
    P5 --> P6[6. Batches]
    P6 --> P7[7. Browsing]
    P7 --> P8[8. Orders]
    P8 --> P9[9. SSLCommerz]
    P9 --> P10[10. Stock integrity]
    P10 --> P11[11. Dashboards]
    P4 --> P12[12. Gemini AI]
    P11 --> P13[13. Frontend polish]
    P12 --> P13
    P13 --> P14[14. Testing + Deploy]
```

**Critical path:** 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 13 → 14 (Phase 12 branches from 4).
**Riskiest areas:** ① BetterAuth ↔ Express session/JWT cross-origin setup (Phase 3) ② SSLCommerz IPN public reachability (Phase 9) ③ Atomic stock deduction + callback idempotency (Phase 10).

---

## Phase 1 — Project Setup and Configuration

**Goal:** A runnable monorepo skeleton with both applications talking to each other.

**Tasks (implementation order):**
1. Initialize the frontend: Next.js (App Router) + TypeScript + ShadCn + Tailwind CSS + Motion.
2. Initialize the backend: Node.js + Express.js + TypeScript with the modular MVC folder layout (`config/`, `middleware/`, `modules/`, `server.ts`) from `04`.
3. Create environment templates — server: JWT secret, BetterAuth secret, MongoDB URI, SSLCommerz credentials, Gemini key, frontend origin for CORS; client: `NEXT_PUBLIC_API_URL`.
4. Ensure `.env` files are git-ignored (never committed).
5. Configure CORS on Express: only the configured frontend origin, `credentials: true`, needed methods/headers.
6. Add a health-check endpoint (`GET /api/health`).

**Dependencies:** none.
**Expected result:** both servers start; browser frontend reaches the API.
**Acceptance criteria:**
- Frontend and backend run with TypeScript, no JS/TS mixing.
- Health endpoint returns `200` from the frontend origin with CORS headers.
- `.env` is excluded from version control.

---

## Phase 2 — Backend Foundation and MongoDB Connection

**Goal:** Database layer, the five models, indexes, seed data, and the standard response/error conventions.

**Tasks:**
1. Connect Mongoose to MongoDB using the environment URI.
2. Define the five schemas exactly per `05`: `users` (BetterAuth base + role/profile/isVerified/isActive), `crops`, `batches`, `orders`, `payments` — with required fields, defaults, enums, and timestamps.
3. Create all indexes from `05` §5, including the **unique sparse `transactionId`** idempotency guard.
4. Build the central error handler and the `{ success, message, data }` / `{ success, message, errors }` response convention (`06` §1).
5. Create the seed script: trusted Admin account + sample active crops (per `01` assumptions).

**Dependencies:** Phase 1.
**Expected result:** models, indexes, seed data, and error conventions ready.
**Acceptance criteria:**
- All five collections exist with correct fields/defaults/enums.
- Indexes confirmed in MongoDB (especially unique sparse `transactionId`).
- Seed creates the Admin and sample crops.
- Errors return consistent JSON with proper HTTP status codes (ER-001).

---

## Phase 3 — BetterAuth Integration and JWT Authentication

**Goal:** One working authentication flow end-to-end (the project's core foundation).

**Tasks:**
1. Configure BetterAuth on the frontend with the MongoDB adapter and password rules (≥ 8 chars, 1 uppercase, 1 lowercase).
2. Implement register (role chosen: `user`/`operator`), login, logout, and session using BetterAuth built-in endpoints; deactivated users rejected at login (UR-06).
3. Implement Express `POST /auth/token`: verify the BetterAuth session **using the same BetterAuth configuration** and shared session data → read the current role **from the database** → issue a signed JWT (`userId`, `role`, 1-hour expiry).
4. Implement the `verifyToken` middleware (signature + expiry → `401`).
5. Configure cross-origin cookie handling (`credentials: 'include'` on frontend, CORS credentials on Express).

**Dependencies:** Phase 2.
**Risk:** cross-origin session cookie + shared BetterAuth config — the hardest integration point; test early with both dev servers running.
**Expected result:** a registered user logs in and receives a valid JWT.
**Acceptance criteria:**
- Buyer and Operator can register and log in; password rules enforced.
- `POST /auth/token` returns a JWT whose `role` matches the database.
- Invalid/missing session → `401`; tampered/expired JWT → `401`.
- No secret appears in any response.

---

## Phase 4 — User Profiles and Role-Based Authorization

**Goal:** RBAC enforcement foundation used by every later phase.

**Tasks:**
1. Implement the `rbac(allowedRoles)` middleware and the ownership-check helper (`04` §6.3 pipeline: token → RBAC → ownership → controller).
2. Implement `GET /api/profile` and `PATCH /api/profile` (allowed fields only; `role`/`isVerified`/`isActive` rejected).
3. Password change through the BetterAuth built-in account endpoint.
4. Frontend: role-based route guards and auth-aware `fetch` wrapper (JWT **in memory**, `Authorization: Bearer` only, discard on logout — `08` §2).

**Dependencies:** Phase 3.
**Expected result:** role-protected API surface and guarded frontend areas.
**Acceptance criteria:**
- Cross-role API access returns `403`; unauthenticated → `401`.
- Profile edits persist; protected fields cannot be changed by users.
- Buyers cannot reach operator/admin routes (UI and API).

---

## Phase 5 — Admin Crop Management and Operator Verification

**Goal:** Admin can manage the crop master list and operator applications.

**Tasks:**
1. Crop endpoints: `GET /api/crops` (public: active only; admin: all), `POST`, `PATCH` (incl. `isActive`), `DELETE` → `409` if referenced by any batch.
2. Admin endpoints: `GET /api/admin/operators/pending`, `PATCH /api/admin/operators/:id/verify` (`approve`/`reject`, no reason), `GET /api/admin/users`, `PATCH /api/admin/users/:id` (`isActive`/`role`).
3. Frontend: Admin crop management page + operator verification list + users page.
4. Operator dashboard notices: "Awaiting Verification" / "Verification Rejected" (`03` §3.1, `07` §2).

**Dependencies:** Phase 4.
**Expected result:** complete Admin management workflows.
**Acceptance criteria:**
- Referenced crop cannot be deleted (`409`); deactivation works.
- Only Admin can verify/deactivate/change roles; attempts by others → `403`.
- Unverified operator sees the notice and cannot create batches (UI + API `403`).

---

## Phase 6 — Harvest Batch Management

**Goal:** Operators manage the full batch lifecycle.

**Tasks:**
1. `POST /api/batches` — verified operators only; server sets `availableQuantityKg = totalQuantityKg`, `status: 'open'`, `operatorId` from token; validation per `07` HB-02–HB-05.
2. `PATCH /api/batches/:id` — owner only, `open` only, `totalQuantityKg ≥ sold`.
3. `DELETE /api/batches/:id` — owner only, only with zero confirmed orders (else `409`).
4. `PATCH /api/batches/:id/status` — whitelisted transitions with **order cascade** (`07` BS-04/BS-05).
5. Frontend: operator batch create/edit/list pages with verification gating.

**Dependencies:** Phase 5.
**Expected result:** full batch CRUD + status lifecycle.
**Acceptance criteria:**
- Unverified/non-owner → `403`; editing closed batches → `400`; qty below sold → `409`.
- Delete with confirmed orders → `409` (cancellation path required).
- Dispatch/deliver cascades to the batch's confirmed orders.

---

## Phase 7 — Buyer Browsing, Search, Filtering and Pagination

**Goal:** Public batch discovery exactly per `06` §5.1.

**Tasks:**
1. `GET /api/batches` — server-side `search`, `crop`, `district`, `sort` (`harvestDate` default | `priceAsc` | `priceDesc`), `page`, `limit` (12); only `open` + unexpired; `soldOut` flag; crop/operator info included.
2. `GET /api/batches/:id` — public detail.
3. Frontend: listing page (search/filter/sort controls, pagination) + batch detail page.
4. Loading, empty, and error states for listing/detail (NFR-006).

**Dependencies:** Phase 6.
**Expected result:** buyers discover batches with working search/filter/sort/pagination.
**Acceptance criteria:**
- All three sort orders work; filters narrow correctly; page 2 shows the next 12.
- Expired/closed batches hidden; sold-out visible with `soldOut: true`.
- States render for loading/empty/error.

---

## Phase 8 — Order Creation and Validation

**Goal:** The pre-order core with server-side validation and price snapshots.

**Tasks:**
1. `POST /api/orders` — Buyer only; validate batch `open` + harvest date not passed; quantity whole number ≥ `minOrderKg` ≤ `availableQuantityKg`; compute `totalAmountBdt` server-side; store snapshots; create order `pending`/`unpaid`. Payment initiation stubbed until Phase 9 (gateway URL placeholder).
2. Order endpoints with role scoping: `GET /api/orders` (buyer own / operator own batches / admin all, `status` filter, newest first, paginated), `GET /api/orders/:id` (ownership-checked).
3. Frontend: order placement form (quantity input with inline validation) + buyer order list/detail pages.

**Dependencies:** Phase 7.
**Expected result:** valid orders are created with correct snapshots; no stock deduction.
**Acceptance criteria:**
- Invalid quantity → `400`; sold out → `409`; guest/non-buyer → `401`/`403`.
- Tampered client price/total has no effect (OR-04).
- Stock unchanged after order creation; snapshots stored and immutable.

---

## Phase 9 — SSLCommerz Sandbox Payment Integration

**Goal:** The complete payment loop: initiate → IPN → confirm/fail → retry.

**Tasks:**
1. Payment initiation integrated into `POST /api/orders` (first attempt) and `POST /api/orders/:id/pay` (retry: `failed → pending`, **new** `payments` record, same order; blocked if paid or past harvest date).
2. `POST /api/payments/ipn` — validate amount, currency (BDT), transaction ID server-side; update the existing attempt record; idempotent acknowledgment for duplicates; success → order `confirmed`/`paid`; failure/cancel → order `failed`, stock unchanged.
3. `GET /api/payments/success|fail|cancel` — redirects to the frontend result page only (**never write payment state**).
4. `GET /api/payments/order/:orderId` — attempt history (ownership-checked).
5. Frontend: result pages reading the latest order status from Express; retry button on failed orders; payment history on order detail.

**Dependencies:** Phase 8.
**Risk:** IPN must be publicly reachable — use the deployed backend or a tunnel for real sandbox testing.
**Expected result:** full sandbox payment cycle with retries.
**Acceptance criteria:**
- Success → `confirmed`/`paid` + transaction record; failure → `failed`, stock unchanged.
- Duplicate IPN → acknowledged, no changes (no double deduction).
- Retry creates a new payment record, never a new order.
- Gateway unreachable → order stays `pending`/`unpaid`, retry available (`502` surfaced as friendly error).

---

## Phase 10 — Stock Management and Overselling Prevention

**Goal:** Prove stock integrity under real conditions (verification-focused phase; wiring happens in Phase 9).

**Tasks:**
1. Confirm deduction path: atomic `findOneAndUpdate({ _id, status: 'open', availableQuantityKg: { $gte: qty } }, { $inc })` inside the validated IPN success handler only.
2. Confirm no-match → order not confirmed; sold quantity derived (`total − available`), never stored.
3. Confirm `totalQuantityKg` edit guard (≥ sold) and Sold Out display condition.
4. Concurrency tests: parallel/duplicate callbacks → exactly one deduction; overselling impossible.

**Dependencies:** Phase 9.
**Risk:** highest-integrity area — test rigorously (AC-06).
**Expected result:** stock guarantees demonstrated.
**Acceptance criteria:**
- Duplicate/parallel callbacks → exactly one stock deduction.
- Concurrent orders cannot push `availableQuantityKg` negative.
- Failed/pending payments never touch stock; cancelled batch does not restore stock (SK-08).

---

## Phase 11 — Role-Based Dashboards and Statistics

**Goal:** The three dashboards with correct calculations.

**Tasks:**
1. `GET /api/dashboard/buyer` — total orders, active (confirmed/dispatched), total kg (paid), total spent (paid only), next upcoming harvest (**own active orders only**), monthly spending, spending by crop name.
2. `GET /api/dashboard/operator` — total/open batches, kg sold, revenue (success − pending refunds), monthly revenue, revenue by crop name, `isVerified` flag.
3. `GET /api/dashboard/admin` — total users, operators (+ pending count), batches, total revenue (all success payments), revenue by crop name, top farmer groups.
4. Frontend: three dashboard pages with charts (per `06` §10), all based on snapshots + paid payments (`07` §10).

**Dependencies:** Phase 10 (buyer/operator), Phase 4 (structure) — primarily 10.
**Expected result:** accurate role-based dashboards.
**Acceptance criteria:**
- Totals exclude `unpaid` and `refund_pending` (DB-01/DB-02).
- Buyer "next harvest" uses own active orders, not platform batches.
- Unverified operator sees verification notice; charts group by crop **name**.

---

## Phase 12 — Gemini AI Assistant

**Goal:** Working AI assistant page.

**Tasks:**
1. `POST /api/ai/chat` inside `modules/ai` — JWT required (any logged-in role), message validated, Gemini called server-side with key from Express env, response returned; prompt scoped to agricultural/platform questions.
2. Frontend: dedicated AI page with navbar link (public view); guests get the inline "Please log in to chat" prompt with login link (no auto-redirect).
3. Friendly error state when Gemini is unavailable (`502`).

**Dependencies:** Phase 4 (auth).
**Expected result:** logged-in users chat with the assistant.
**Acceptance criteria:**
- Guest → `401` + inline prompt; any logged-in role → reply.
- Gemini key never appears in responses or client code.
- Page renders publicly without chat capability.

---

## Phase 13 — Frontend Integration, Responsive UI and Error Handling

**Goal:** A cohesive, responsive, polished application covering all three journeys.

**Tasks:**
1. Navbar with role-based navigation (browse, orders, dashboards, AI, admin links) and auth state.
2. Consistent loading / empty / error / success states across every data view (NFR-006).
3. Responsive pass: desktop, tablet, mobile (NFR-001) using Tailwind breakpoints; Motion animations used sparingly.
4. Auth-aware API layer: JWT in memory, Bearer header, logout discard, guest redirects from protected pages.
5. Unified error handling: friendly messages for `401/403/404/409/500/502`, no raw stack traces.

**Dependencies:** Phases 5–12.
**Expected result:** complete browser-ready UI.
**Acceptance criteria:**
- Buyer, Operator, and Admin journeys work end-to-end in the browser (AC-02–AC-04).
- No layout breakage at common breakpoints.
- Every list/page shows loading, empty, error, and success states.

---

## Phase 14 — Testing, Deployment and README

**Goal:** Verified, deployed, documented deliverable matching the assignment criteria.

**Tasks:**
1. Test the three end-to-end journeys (AC-02–AC-04) manually/scripted.
2. Integrity tests: payment success/failure/retry/duplicate IPN, stock deduction exactly once (AC-06).
3. RBAC tests: cross-role and cross-user access blocked (AC-07).
4. Business-rule spot checks from `07` (transitions, crop/batch deletion guards, verification gating).
5. Deploy frontend + backend over **HTTPS**; configure production env vars and CORS origin; run seed data.
6. Verify real SSLCommerz sandbox IPN against the deployed backend.
7. README (setup, env vars, credentials, features) + required GitHub commits + documentation bundle (`docs/01`–`09`).

**Dependencies:** Phase 13.
**Expected result:** live, documented, assignment-ready application.
**Acceptance criteria:**
- All acceptance criteria from `02` §10 (AC-01–AC-11) pass.
- HTTPS live on frontend and backend; sandbox payment verified via real IPN.
- README complete; commits and documentation requirements fulfilled.

---

## Summary

| Phase | Focus | Key dependency | Risk |
|---|---|---|---|
| 1 | Setup & config | — | low |
| 2 | Backend foundation, models, indexes, seed | 1 | low |
| 3 | BetterAuth + JWT | 2 | **high** |
| 4 | Profiles + RBAC | 3 | medium |
| 5 | Crops + verification | 4 | low |
| 6 | Batch management | 5 | medium |
| 7 | Browsing/search/pagination | 6 | low |
| 8 | Order creation & validation | 7 | medium |
| 9 | SSLCommerz payments | 8 | **high** |
| 10 | Stock integrity proof | 9 | **high** |
| 11 | Dashboards & statistics | 10 | medium |
| 12 | Gemini AI | 4 | low |
| 13 | Frontend polish & responsiveness | 11, 12 | medium |
| 14 | Testing, deployment, README | 13 | medium |

*End of document — implementation plan derived strictly from `docs/01`–`docs/08`; no code written, no decisions changed.*
