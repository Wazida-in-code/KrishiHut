# KrishiHut — API Contracts

**Document:** `06-api-contracts.md`
**Project:** KrishiHut — Farm-to-Home Harvest Pre-Order Platform
**Sources of truth:** `docs/01-project-overview.md`, `docs/02-requirements.md`, `docs/03-user-flows.md`, `docs/04-system-architecture.md`, `docs/05-database-design.md`

---

## 1. General Conventions

- **Base URL:** Express API, e.g. `NEXT_PUBLIC_API_URL` (all resource routes use the `/api` prefix).
- **Auth:** Protected routes require `Authorization: Bearer <jwt>`. `POST /auth/token` uses the BetterAuth session cookie (`credentials: 'include'`).
- **Roles:** `user` (Buyer), `operator`, `admin`.
- **Content type:** JSON request/response bodies.
- **Success shape:** `{ "success": true, "message": "...", "data": ... }`
- **Error shape:** `{ "success": false, "message": "...", "errors": [...] }` (validation errors include field messages).
- **Pagination:** `page` (default 1), `limit` (batches: 12). Lists return `{ items, page, totalPages, total }`.
- **Status codes used:** `200` OK · `201` Created · `400` validation · `401` unauthenticated · `403` forbidden/role · `404` not found · `409` conflict · `502` gateway unreachable · `500` server error.

---

## 2. Authentication and Token

### 2.1 BetterAuth built-in endpoints (frontend ↔ BetterAuth directly)

| Purpose | Endpoint (BetterAuth API) | Auth | Roles |
|---|---|---|---|
| Register (email + password, role chosen at registration) | `POST /api/auth/sign-up/email` | public | public |
| Login | `POST /api/auth/sign-in/email` | public | public |
| Logout / session check | `POST /api/auth/sign-out` · `GET /api/auth/get-session` | session | logged-in |

> BetterAuth is mounted on Express at `/api/auth` with the MongoDB adapter (`usePlural` → the shared `users`/`sessions` collections) — no custom auth routes are invented. Password rules (≥ 8 chars, 1 uppercase, 1 lowercase) are enforced by BetterAuth server-side before a user is created; the stored `role` is sanitized there too (only `user`/`operator`, never `admin`).

### 2.2 `POST /auth/token`

| Item | Value |
|---|---|
| Purpose | Exchange BetterAuth session for a signed JWT (`userId`, `role`, expiry) |
| Auth | BetterAuth session cookie (`credentials: 'include'`) |
| Roles | Any logged-in user |
| Request body | none |

**Success `200`:**
```json
{ "success": true, "data": { "token": "<jwt>", "role": "user", "expiresIn": 3600 } }
```
> Role is read from the database at issuance — never from frontend input.

**Errors:** `401` no/invalid session · `500` issuance failure.

---

## 3. User Profiles

### 3.1 `GET /api/profile`

| Item | Value |
|---|---|
| Purpose | Get own profile |
| Auth | JWT · Roles: `user`, `operator`, `admin` |

**Success `200`:**
```json
{ "success": true, "data": { "id": "...", "email": "...", "name": "...", "role": "operator", "phone": "...", "district": "...", "address": "...", "farmName": "...", "isVerified": true } }
```
**Errors:** `401` missing/invalid token.

### 3.2 `PATCH /api/profile`

| Item | Value |
|---|---|
| Purpose | Update own profile |
| Auth | JWT · Roles: `user`, `operator`, `admin` |
| Body | `{ name?, phone?, district?, address?, farmName? }` (`farmName` applies to operators) |

**Rules:** `role` and `isVerified` are **not** accepted from users.

**Success `200`:** updated profile JSON.
**Errors:** `400` validation · `401` · `403` (attempt to change protected fields).

### 3.3 Password change

Handled by **BetterAuth built-in account endpoint** (session required, old password verified, rules of FR-002 enforced). No custom Express route.

---

## 4. Crops (Admin)

### 4.1 `GET /api/crops`

| Item | Value |
|---|---|
| Purpose | List crops (filter dropdowns / admin management) |
| Auth | optional JWT · Roles: public sees `isActive: true` only; `admin` sees all |

**Success `200`:** `{ "success": true, "data": { "items": [ { "id", "name", "imageUrl", "isActive" } ] } }`
**Errors:** `500`.

### 4.2 `POST /api/crops`

| Item | Value |
|---|---|
| Purpose | Create crop |
| Auth | JWT · Roles: `admin` |
| Body | `{ name, imageUrl? }` |

**Success `201`:** created crop JSON.
**Errors:** `400` empty name · `401` · `403` non-admin · `409` duplicate name.

### 4.3 `PATCH /api/crops/:id`

| Item | Value |
|---|---|
| Purpose | Update crop name/image or toggle `isActive` (deactivation is the alternative to blocked deletion) |
| Auth | JWT · Roles: `admin` |
| Body | `{ name?, imageUrl?, isActive? }` |

**Success `200`:** updated crop.
**Errors:** `400` · `401` · `403` · `404`.

### 4.4 `DELETE /api/crops/:id`

| Item | Value |
|---|---|
| Purpose | Delete an **unreferenced** crop |
| Auth | JWT · Roles: `admin` |

**Success `200`:** `{ "success": true, "message": "Crop deleted" }`
**Errors:** `404` not found · `409` crop referenced by any batch (deactivate instead) · `403`.

---

## 5. Harvest Batches

### 5.1 `GET /api/batches`

| Item | Value |
|---|---|
| Purpose | Buyer/public browsing with server-side search, filter, sort, pagination |
| Auth | public · Roles: public (returns only `status: 'open'` batches with harvest date not passed; sold-out batches included with `availableQuantityKg: 0`) |
| Query | `search` (crop name keyword), `crop` (cropId), `district`, `sort` = `harvestDate` (default) \| `priceAsc` \| `priceDesc`, `page` (default 1), `limit` (default 12) |

**Success `200`:**
```json
{ "success": true, "data": { "items": [ { "id", "crop": { "id", "name", "imageUrl" }, "operatorName", "district", "harvestDate", "totalQuantityKg", "availableQuantityKg", "pricePerKgBdt", "minOrderKg", "deliveryChargeBdt", "status", "soldOut" } ], "page": 1, "totalPages": 3, "total": 31 } }
```
**Errors:** `400` invalid sort/page params · `500`.

### 5.2 `GET /api/batches/:id`

| Item | Value |
|---|---|
| Purpose | Batch detail (open or expired shown read-only) |
| Auth | public |

**Success `200`:** batch JSON as above + `createdAt`.
**Errors:** `404` unknown batch.

### 5.3 `POST /api/batches`

| Item | Value |
|---|---|
| Purpose | Create harvest batch |
| Auth | JWT · Roles: `operator` (**must be `isVerified: true`**) |
| Body | `{ cropId, district, harvestDate, totalQuantityKg, pricePerKgBdt, minOrderKg, deliveryChargeBdt }` |

**Rules:** server sets `availableQuantityKg = totalQuantityKg`, `status: 'open'`, `operatorId` from token.

**Success `201`:** created batch JSON.
**Errors:** `400` validation (future harvest date, positive values, `minOrderKg ≤ total`, active crop) · `401` · `403` non-operator · `403` unverified operator · `404` inactive/unknown crop.

### 5.4 `PATCH /api/batches/:id`

| Item | Value |
|---|---|
| Purpose | Edit batch (owner only, while `open`) |
| Auth | JWT · Roles: `operator` (owner) |
| Body | `{ district?, harvestDate?, totalQuantityKg?, pricePerKgBdt?, minOrderKg?, deliveryChargeBdt?, cropId? }` |

**Rules:** `totalQuantityKg ≥ (total − available)`; blocked unless `status: 'open'`.

**Success `200`:** updated batch.
**Errors:** `401` · `403` non-owner · `404` · `409` quantity below sold · `400` not editable (`dispatched`/`delivered`/`cancelled`).

### 5.5 `DELETE /api/batches/:id`

| Item | Value |
|---|---|
| Purpose | Delete batch with **zero confirmed orders** |
| Auth | JWT · Roles: `operator` (owner) |

**Success `200`:** `{ "success": true, "message": "Batch deleted" }`
**Errors:** `403` non-owner · `404` · `409` confirmed orders exist (cancellation required instead).

### 5.6 `PATCH /api/batches/:id/status`

| Item | Value |
|---|---|
| Purpose | Owner updates batch status with order cascade |
| Auth | JWT · Roles: `operator` (owner) |
| Body | `{ status: "dispatched" \| "delivered" \| "cancelled" }` |

**Rules:**
- `open → dispatched`: all `confirmed` orders → `dispatched`.
- `dispatched → delivered`: all `dispatched` orders → `delivered`.
- `open → cancelled`: `confirmed` orders → `cancelled` + `paymentStatus: refund_pending`; `pending`/`failed` orders → `cancelled`.

**Success `200`:** `{ "success": true, "message": "Batch dispatched", "data": { "status": "dispatched", "ordersUpdated": 4 } }`
**Errors:** `400` invalid transition · `403` non-owner · `404`.

---

## 6. Orders (Buyer and Operator)

### 6.1 `POST /api/orders`

| Item | Value |
|---|---|
| Purpose | Create pre-order **and** initiate the first SSLCommerz payment attempt |
| Auth | JWT · Roles: `user` (Buyer) only |
| Body | `{ batchId, quantityKg }` |

**Rules (server-side):** batch `open` + harvest date not passed; `quantityKg` whole number ≥ `minOrderKg` ≤ `availableQuantityKg`; total = `quantityKg × pricePerKgSnapshot + deliveryChargeSnapshot` (BDT). Creates order `pending`/`unpaid` + payment attempt `pending`, initiates gateway. **No stock deduction.**

**Success `201`:**
```json
{ "success": true, "data": { "orderId": "...", "paymentId": "...", "totalAmountBdt": 1250, "gatewayUrl": "https://sandbox.sslcommerz.com/..." } }
```
**Errors:** `400` invalid quantity/date · `401` guest · `403` non-buyer · `404` batch not found/closed · `409` sold out · `502` gateway unreachable (order stays `pending`/`unpaid`, retry later).

### 6.2 `POST /api/orders/:id/pay`

| Item | Value |
|---|---|
| Purpose | Retry payment: **new payment attempt for the same order** (never a new order) |
| Auth | JWT · Roles: `user` (own order) |
| Body | none |

**Rules:** order must be `pending`/`failed` with `paymentStatus: 'unpaid'`; batch harvest date not passed. Sets `failed → pending`, creates a new `payments` record (`pending`), initiates gateway.

**Success `200`:** `{ "success": true, "data": { "orderId": "...", "paymentId": "...", "gatewayUrl": "..." } }`
**Errors:** `401` · `403` not owner/non-buyer · `404` · `409` already paid or harvest date passed · `502` gateway unreachable.

### 6.3 `GET /api/orders`

| Item | Value |
|---|---|
| Purpose | Role-scoped order list, newest first |
| Auth | JWT · Roles: all (scope differs) |
| Query | `status` (optional order status filter), `batchId` (operators/admin, optional), `page`, `limit` |

**Scoping:** Buyer → own orders only · Operator → orders of own batches only · Admin → all orders.

**Success `200`:**
```json
{ "success": true, "data": { "items": [ { "id", "batch": { "id", "cropName", "district", "harvestDate" }, "quantityKg", "pricePerKgSnapshot", "deliveryChargeSnapshot", "totalAmountBdt", "status", "paymentStatus", "createdAt" } ], "page": 1, "totalPages": 2, "total": 15 } }
```
**Errors:** `401` · `403`.

### 6.4 `GET /api/orders/:id`

| Item | Value |
|---|---|
| Purpose | Order detail incl. price snapshot and payment attempts |
| Auth | JWT · Roles: buyer (own) / operator (own batch's order) / admin |

**Success `200`:** order JSON + `"payments": [ { "id", "amountBdt", "currency", "transactionId", "status", "createdAt" } ]`.
**Errors:** `401` · `403` not allowed to view · `404`.

---

## 7. Payments (SSLCommerz)

### 7.1 `POST /api/payments/ipn`

| Item | Value |
|---|---|
| Purpose | **Authoritative** server-to-server callback: validate → update → deduct stock exactly once |
| Auth | Gateway call (server-to-server); signature/fields validated server-side |
| Body | SSLCommerz IPN payload (transaction id, amount, status, currency, order/tran id fields) |

**Processing (idempotent):**
1. Validate amount, currency (`BDT`), and transaction ID against the stored attempt/order (DV-010).
2. If the attempt is already processed → acknowledge, **no changes** (no duplicate stock deduction).
3. Success → payment record `success` + `transactionId`; atomic `findOneAndUpdate` on batch (`availableQuantityKg ≥ qty`, `$inc`); order → `confirmed` / `paid`.
4. Failure/cancel → payment record `failed`/`cancelled`; order → `failed`; **stock unchanged**.

**Success `200`:** `{ "success": true, "message": "IPN processed" }`
**Errors:** `400` invalid/insufficient payload · `404` unknown order/attempt · `409` already processed (acknowledged) · `500`.

> Browser redirects below **never** mark an order as paid; the frontend reads the latest order status from Express.

### 7.2 `GET /api/payments/success` · `GET /api/payments/fail` · `GET /api/payments/cancel`

| Item | Value |
|---|---|
| Purpose | Browser return redirects → frontend result page (no database writes) |
| Auth | public |

**Success `302`:** redirect to the frontend order/result page with query params for display only.
**Errors:** `400` missing params → redirect to frontend error page.

### 7.3 `GET /api/payments/order/:orderId`

| Item | Value |
|---|---|
| Purpose | Payment attempt history for an order (one record per attempt) |
| Auth | JWT · Roles: buyer (own) / operator (own batch) / admin |

**Success `200`:**
```json
{ "success": true, "data": { "items": [ { "id", "orderId", "batchId", "amountBdt", "currency": "BDT", "transactionId", "status", "createdAt" } ] } }
```
**Errors:** `401` · `403` · `404`.

---

## 8. AI Assistant (Gemini)

### POST /api/ai/chat

| Item | Value |
|---|---|
| Purpose | Send a message to the Gemini-powered assistant |
| Auth | Optional session. All users may chat: Guest, Buyer (user), Operator, and Admin. The backend detects role from the session (guest when no session). |
| Body | { "message": "..." } (also accepts 	ext for compatibility) |

**Rules:** Gemini API key stays in Express env vars - never returned to the client. Prompts scoped to KrishiHut/agricultural/platform questions. Answers are role-based and enforced on the backend/API (not only UI/prompts): guests get general/public info only; buyers get buyer-related help; operators get operator-related help; admins get admin-related help. If a request is outside the user's role, the assistant replies with the standard role-access message. The assistant must not expose other users' private information, DB records, credentials, or internal system data, and must not invent features or claim actions were completed.

**Success 200:**
`json
{ "success": true, "data": { "reply": "..." } }
`
**Errors:** 400 empty message; 502 Gemini unavailable; 500.

---

## 9. Admin Dashboard and Management

### 9.1 `GET /api/admin/operators/pending`

| Item | Value |
|---|---|
| Purpose | List operators awaiting verification |
| Auth | JWT · Roles: `admin` |

**Success `200`:** `{ "success": true, "data": { "items": [ { "id", "name", "email", "farmName", "district", "isVerified", "createdAt" } ] } }`
**Errors:** `401` · `403`.

### 9.2 `PATCH /api/admin/operators/:id/verify`

| Item | Value |
|---|---|
| Purpose | Approve or reject an operator application (no rejection reason) |
| Auth | JWT · Roles: `admin` |
| Body | `{ "action": "approve" \| "reject" }` |

**Rules:** approve → `isVerified: true`; reject → stays `false`. Only Admin can change verification.

**Success `200`:** `{ "success": true, "message": "Operator approved", "data": { "id": "...", "isVerified": true } }`
**Errors:** `400` invalid action · `401` · `403` · `404` · `409` not an operator.

### 9.3 `GET /api/admin/users`

| Item | Value |
|---|---|
| Purpose | List all users with role and verification status |
| Auth | JWT · Roles: `admin` |
| Query | `role` (optional), `page`, `limit` |

**Success `200:** paginated items: `{ id, name, email, role, isVerified, createdAt }`.
**Errors:** `401` · `403`.

### 9.4 `PATCH /api/admin/users/:id`

| Item | Value |
|---|---|
| Purpose | Change a user's role |
| Auth | JWT · Roles: `admin` |
| Body | `{ role: "user" \| "operator" \| "admin" }` |

**Rules:** a user can never change their own role; only Admin can.

**Success `200`:** updated user (password/hash never returned).
**Errors:** `400` invalid role · `401` · `403` · `404`.

### 9.5 `GET /api/admin/batches`

| Item | Value |
|---|---|
| Purpose | Monitor all batches platform-wide |
| Auth | JWT · Roles: `admin` |
| Query | `status` (optional), `page`, `limit` |

**Success `200`:** paginated batch items with operator and crop info.
**Errors:** `401` · `403`.

### 9.6 `GET /api/admin/transactions`

| Item | Value |
|---|---|
| Purpose | Monitor all payment transactions |
| Auth | JWT · Roles: `admin` |
| Query | `status` (optional), `page`, `limit` |

**Success `200`:** paginated payment items (`orderId`, `batchId`, `amountBdt`, `currency`, `transactionId`, `status`, `createdAt`).
**Errors:** `401` · `403`.

---

## 10. Role-Based Dashboard Statistics

> Dashboard figures use **stored order price snapshots** and **validated payment records** (`status: 'success'`), never current batch prices.

### 10.1 `GET /api/dashboard/buyer`

| Item | Value |
|---|---|
| Purpose | Buyer stats: total orders, active orders (confirmed/dispatched), total kg purchased, total spent, next upcoming harvest, monthly spending chart, spending by crop |
| Auth | JWT · Roles: `user` |

**Success `200`:**
```json
{ "success": true, "data": { "totalOrders": 8, "activeOrders": 2, "totalKg": 25.5, "totalSpentBdt": 4320, "nextHarvest": { "cropName": "Strawberry", "harvestDate": "2026-12-30" }, "monthlySpending": [ { "month": "2026-11", "amountBdt": 1500 } ], "spendingByCrop": [ { "cropName": "Strawberry", "amountBdt": 2800 } ] } }
```
**Errors:** `401` · `403` (non-buyer).

### 10.2 `GET /api/dashboard/operator`

| Item | Value |
|---|---|
| Purpose | Operator stats: total batches, open batches, total kg sold, total revenue (success payments minus pending refunds), monthly revenue chart, revenue by crop, verification notice flag |
| Auth | JWT · Roles: `operator` |

**Success `200`:**
```json
{ "success": true, "data": { "totalBatches": 6, "openBatches": 2, "totalKgSold": 140, "totalRevenueBdt": 52000, "isVerified": true, "monthlyRevenue": [ { "month": "2026-12", "amountBdt": 20000 } ], "revenueByCrop": [ { "cropName": "Mango", "amountBdt": 30000 } ] } }
```
**Errors:** `401` · `403` (non-operator).

### 10.3 `GET /api/dashboard/admin`

| Item | Value |
|---|---|
| Purpose | Platform stats: total users, total operators (+ count awaiting verification), total batches, total revenue (all success payments), revenue by crop, top farmer groups by revenue |
| Auth | JWT · Roles: `admin` |

**Success `200`:**
```json
{ "success": true, "data": { "totalUsers": 120, "totalOperators": 15, "pendingVerifications": 3, "totalBatches": 40, "totalRevenueBdt": 250000, "revenueByCrop": [ { "cropName": "Mango", "amountBdt": 90000 } ], "topOperators": [ { "farmName": "Green Valley Farm", "revenueBdt": 60000 } ] } }
```
**Errors:** `401` · `403` (non-admin).

---

## 11. RBAC Matrix (quick reference)

| Endpoint group | Public | `user` (Buyer) | `operator` | `admin` |
|---|---|---|---|---|
| BetterAuth register/login | ✅ | ✅ | ✅ | ❌ (trusted method) |
| `POST /auth/token` | ❌ (session) | ✅ | ✅ | ✅ |
| Profile get/update | ❌ | ✅ (own) | ✅ (own) | ✅ (own) |
| Crops read | ✅ (active) | ✅ (active) | ✅ (active) | ✅ (all) |
| Crops create/update/delete | ❌ | ❌ | ❌ | ✅ |
| Batches list/detail | ✅ | ✅ | ✅ | ✅ |
| Batches create | ❌ | ❌ | ✅ (verified) | ❌ |
| Batches edit/delete/status | ❌ | ❌ | ✅ (owner, rules apply) | ❌ |
| Orders create / retry pay | ❌ | ✅ (own) | ❌ | ❌ |
| Orders list/detail | ❌ | ✅ (own) | ✅ (own batches) | ✅ (all) |
| Payment IPN / redirects | gateway/browser | — | — | — |
| Payments history | ❌ | ✅ (own) | ✅ (own batches) | ✅ (all) |
| AI chat | Yes (guest/public info only) | Yes (buyer scope) | Yes (operator scope) | Yes (admin scope) |
| Admin management | ❌ | ❌ | ❌ | ✅ |
| Dashboards | ❌ | buyer stats | operator stats | admin stats |

---

## 12. Key API Rules (summary)

1. Payment retries create a **new payment attempt record**, never a new order.
2. **IPN is the only** mechanism that confirms payment and deducts stock; browser redirects never write payment state.
3. Stock deduction is atomic and conditional (`availableQuantityKg ≥ quantityKg`); duplicate IPNs are acknowledged without side effects.
4. Only **verified** operators create batches; owners only edit/update/delete their own batches.
5. Buyers access only their own orders; operators only their own batches' orders; admin sees everything.
6. Dashboards read **order price snapshots + success payments** only.
7. Server-side search/filter/sort/pagination on batch and list endpoints; server calculates all totals.
8. No secrets (JWT secret, BetterAuth secret, Gemini key, SSLCommerz credentials) appear in any response.

---

*End of document — contracts derived from `docs/01`–`docs/05` and approved API decisions; payment routes consistently use the `/api` prefix, `POST /auth/token` unchanged.*
