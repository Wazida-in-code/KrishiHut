# KrishiHut — Database Design

**Document:** `05-database-design.md`
**Project:** KrishiHut — Farm-to-Home Harvest Pre-Order Platform
**Sources of truth:** `docs/01-project-overview.md`, `docs/02-requirements.md`, `docs/03-user-flows.md`, `docs/04-system-architecture.md`

---

## 1. Database Overview

KrishiHut uses a **single MongoDB database** accessed through **Mongoose** in the Express backend.

- **BetterAuth MongoDB Adapter** manages authentication data: the `users` documents (registration, login, sessions). The application extends the **same user document** with role and profile fields — **no duplicate custom users collection** is created.
- Application data is stored in **exactly five collections**: `users`, `crops`, `batches`, `orders`, `payments`.
- All amounts are **BDT (৳)** — no multi-currency fields.
- All writes (totals, stock, status changes) happen **server-side**; client-supplied prices or roles are never trusted.
- Stock is deducted **atomically only after successful server-side payment validation**, using conditional MongoDB updates to prevent overselling.

---

## 2. Collection Overview

| Collection | Created / Updated By | Primary Purpose |
|---|---|---|
| `users` | BetterAuth (register) / user profile updates / Admin | Every account, its role and profile; operators also have a farm name and verified flag |
| `crops` | Admin (full CRUD) | Master list of crops that batches are created from |
| `batches` | Created and managed by a verified Operator | One upcoming harvest of one crop, with kg capacity and price |
| `orders` | Created by a Buyer; status follows the batch | A buyer's pre-order of N kg from one batch (with a full price snapshot) |
| `payments` | Created by the SSLCommerz payment flow | One record per payment attempt (valid, failed or cancelled) |

---

## 3. Detailed Collection Schemas

### 3.1 `users`

Managed by BetterAuth (base fields: unique email, hashed password, session records in `sessions`). Application fields are added to the same document.

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | BetterAuth/MongoDB generated |
| `email` | string | ✅ | — | Unique (BetterAuth) |
| `password` | string (hash) | ✅ | — | Hashed by BetterAuth; never plaintext |
| `name` | string | ✅ | — | Display name |
| `role` | `'user' \| 'operator' \| 'admin'` | ✅ | `'user'` | Chosen at registration; users cannot self-change; only Admin can change it |
| `phone` | string | optional | — | Editable in profile |
| `district` | string | optional | — | Editable in profile |
| `address` | string | optional | — | Editable in profile |
| `farmName` | string | optional | — | Operators only (farm/group name) |
| `isVerified` | boolean | ✅ | `false` | Admin-controlled; operators need `true` to create batches |
| `isActive` | boolean | ✅ | `true` | Admin deactivation (`false` → login blocked, data kept) |
| `createdAt` | Date | auto | now | Timestamps |
| `updatedAt` | Date | auto | now | Timestamps |

**Relationships:** `users 1—N batches` (as operator) · `users 1—N orders` (as buyer)

**Validation rules:**

- Email format valid and unique; password ≥ 8 chars, ≥ 1 uppercase, ≥ 1 lowercase (enforced by BetterAuth).
- `role` is read from the database when issuing a JWT — never from frontend input.
- Only Admin may modify `role`, `isVerified`, `isActive`.
- Operators may edit `name`, `phone`, `district`, `address`, `farmName` — never `isVerified`.
- Admin accounts are created through a trusted method (not public registration).

---

### 3.2 `crops`

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | Referenced by batches |
| `name` | string | ✅ | — | Crop name (trimmed, non-empty) |
| `imageUrl` | string | optional | — | Optional crop image |
| `isActive` | boolean | ✅ | `true` | Deactivated crops are not selectable for new batches |
| `createdAt` | Date | auto | now | Timestamps |
| `updatedAt` | Date | auto | now | Timestamps |

**Relationships:** `crops 1—N batches`

**Validation rules:**

- Admin-only full CRUD.
- A crop **cannot be deleted** while referenced by any batch — Admin deactivates it instead (`isActive: false`).
- No category or description fields (confirmed decision).

---

### 3.3 `batches`

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — |
| `cropId` | ObjectId → `crops` | ✅ | — | Must reference an existing, active crop |
| `operatorId` | ObjectId → `users` | ✅ | — | Owning operator (must be verified) |
| `district` | string | ✅ | — | Location of the harvest |
| `harvestDate` | Date | ✅ | — | Must be a valid future date at creation |
| `totalQuantityKg` | number | ✅ | — | Original harvest capacity; **cannot be reduced below sold quantity** |
| `availableQuantityKg` | number | ✅ | `= totalQuantityKg` | Remaining stock; atomically decremented on payment success only |
| `pricePerKgBdt` | number | ✅ | — | BDT per kg; editable only while `open` |
| `minOrderKg` | number | ✅ | — | Minimum order; ≤ `totalQuantityKg` |
| `deliveryChargeBdt` | number | ✅ | — | Flat per-batch charge in BDT (0 allowed) |
| `status` | `'open' \| 'dispatched' \| 'delivered' \| 'cancelled'` | ✅ | `'open'` | Sold Out is a display condition, **not** a status |
| `createdAt` | Date | auto | now | Timestamps |
| `updatedAt` | Date | auto | now | Timestamps |

**Relationships:** `batches N—1 crops` · `batches N—1 users` (operator) · `batches 1—N orders` · `batches 1—N payments`

**Validation rules:**

- Only verified operators (`isVerified: true`) may create batches.
- Editable only while `status: 'open'`; `delivered` and `cancelled` are final.
- `totalQuantityKg - availableQuantityKg` = sold quantity (derived; **never stored**).
- New `totalQuantityKg` ≥ sold quantity (BR-005).
- `minOrderKg` ≤ `totalQuantityKg`; all money/quantity values positive (delivery charge may be 0).
- Status transitions whitelist: `open → dispatched → delivered`, `open → cancelled`; owner-only.
- Delete allowed only when no confirmed orders exist; otherwise cancellation is required.
- Sold Out displayed when `availableQuantityKg === 0`.

---

### 3.4 `orders`

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — |
| `buyerId` | ObjectId → `users` | ✅ | — | Ordering buyer |
| `batchId` | ObjectId → `batches` | ✅ | — | Batch being pre-ordered |
| `quantityKg` | number | ✅ | — | Whole kg; ≥ `minOrderKg`, ≤ `availableQuantityKg` at validation time |
| `pricePerKgSnapshot` | number | ✅ | — | Price at order creation — **never changes** |
| `deliveryChargeSnapshot` | number | ✅ | — | Delivery charge at order creation — **never changes** |
| `totalAmountBdt` | number | ✅ | — | Server-calculated: `quantityKg × pricePerKgSnapshot + deliveryChargeSnapshot` |
| `status` | `'pending' \| 'confirmed' \| 'dispatched' \| 'delivered' \| 'failed' \| 'cancelled'` | ✅ | `'pending'` | Whitelisted transitions only |
| `paymentStatus` | `'unpaid' \| 'paid' \| 'refund_pending'` | ✅ | `'unpaid'` | Tracked separately from order status |
| `createdAt` | Date | auto | now | Newest-first listings |
| `updatedAt` | Date | auto | now | Timestamps |

**Relationships:** `orders N—1 users` (buyer) · `orders N—1 batches` · `orders 1—N payments`

**Status transitions (whitelist):**

- `pending → confirmed → dispatched → delivered`
- `pending → failed` (payment failed/cancelled)
- `confirmed → cancelled` (batch cancelled by operator)
- Retry path: `failed → pending` (same order, new payment attempt — **no duplicate orders**)
- Batch cancel sets `confirmed → cancelled` with `paymentStatus: refund_pending`

**Validation rules:**

- Placed only by authenticated buyers on `open` batches before the harvest date.
- Quantity validated **server-side**: positive whole number, ≥ `minOrderKg`, ≤ `availableQuantityKg`.
- Totals calculated **server-side** from stored batch price at creation; client prices never trusted.
- Price snapshots never update if the operator later edits the batch.
- Dashboards (buyer spending, operator revenue) read **snapshots + successful payments**, not current batch prices.
- Buyers cannot cancel confirmed/paid orders; no buyer-side refund action exists.

---

### 3.5 `payments`

**One record per payment attempt** (retries create new records, never duplicate orders).

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — |
| `orderId` | ObjectId → `orders` | ✅ | — | The order this attempt pays for |
| `batchId` | ObjectId → `batches` | ✅ | — | Denormalized for batch/revenue lookups |
| `amountBdt` | number | ✅ | — | Expected amount, validated against the order total |
| `currency` | string | ✅ | `'BDT'` | Only BDT supported |
| `transactionId` | string | on callback | `null` | SSLCommerz transaction ID |
| `status` | `'pending' \| 'success' \| 'failed' \| 'cancelled'` | ✅ | `'pending'` | `pending → success / failed / cancelled` |
| `createdAt` | Date | auto | now | Timestamps |
| `updatedAt` | Date | auto | now | Timestamps |

**Relationships:** `payments N—1 orders` · `payments N—1 batches`

**Validation rules:**

- Record created when an attempt starts (`pending`); the gateway callback updates **that same record**.
- Every retry creates a **new** payment record; the order is reused (`failed → pending`).
- Order's `paymentStatus` (`unpaid`/`paid`/`refund_pending`) lives on the **order**, not here.
- Callback validated server-side: amount, currency, transaction ID match; duplicate callbacks processed **once** (idempotent).
- Only `status: 'success'` contributes to revenue/spending totals.
- `refund_pending` orders are never counted as valid revenue (operator revenue = success payments minus pending refunds).

---

## 4. Collection Relationships

```mermaid
erDiagram
    users ||--o{ batches : "operator owns"
    users ||--o{ orders : "buyer places"
    crops ||--o{ batches : "referenced by"
    batches ||--o{ orders : "contains"
    batches ||--o{ payments : "referenced by"
    orders ||--o{ payments : "attempts for"
```

| Relationship | Cardinality | Link field |
|---|---|---|
| users (operator) → batches | 1—N | `batches.operatorId` |
| users (buyer) → orders | 1—N | `orders.buyerId` |
| crops → batches | 1—N | `batches.cropId` |
| batches → orders | 1—N | `orders.batchId` |
| orders → payments | 1—N | `payments.orderId` |
| batches → payments | 1—N | `payments.batchId` |

> No separate `sessions` application collection is designed here — BetterAuth owns session storage internally.

---

## 5. MongoDB Indexes

| Collection | Index | Purpose |
|---|---|---|
| `users` | `email` (unique) | Login lookup (BetterAuth) |
| `users` | `role` | Role-based queries (verification lists, admin stats) |
| `users` | `isActive` | Active-user filtering |
| `crops` | `name` | Fast crop lookup/search |
| `crops` | `isActive` | Active crop dropdowns |
| `batches` | `{ status: 1, harvestDate: 1 }` | Buyer listing: open batches sorted by harvest date |
| `batches` | `operatorId` | Operator dashboard / my-batches queries |
| `batches` | `cropId` | Filter batches by crop |
| `batches` | `district` | Filter batches by district |
| `orders` | `{ buyerId: 1, createdAt: -1 }` | Buyer order history, newest first |
| `orders` | `{ batchId: 1, status: 1 }` | Operator's orders per batch; cascade status updates |
| `orders` | `status` | Status filters and dashboard counts |
| `payments` | `orderId` | Order payment history / retry lookups |
| `payments` | `status` | Revenue calculations (success only) |
| `payments` | `transactionId` (unique, sparse) | **Idempotency guard** — duplicate callbacks can't insert twice |

---

## 6. Important Data Validation Rules

| # | Rule | Where enforced |
|---|---|---|
| V-01 | Email valid + unique; password ≥ 8 chars, 1 uppercase, 1 lowercase | BetterAuth |
| V-02 | Role read from DB at JWT issuance; frontend role never trusted | `auth` module |
| V-03 | Order quantity: positive **whole number**, ≥ `minOrderKg`, ≤ `availableQuantityKg` | orders service (server-side) |
| V-04 | `totalAmountBdt = quantityKg × pricePerKgSnapshot + deliveryChargeSnapshot` — computed only on server | orders service |
| V-05 | Harvest date must be a valid **future** date when creating a batch | batches service |
| V-06 | `totalQuantityKg` edit ≥ sold (`total − available`) | batches service |
| V-07 | Batch `cropId` must reference an existing **active** crop | batches service |
| V-08 | Status transitions limited to whitelists (orders + batches); invalid transitions rejected | services |
| V-09 | Crop deletion blocked while referenced by any batch → deactivate instead | crops service |
| V-10 | Batch deletion blocked when confirmed orders exist → cancellation required | batches service |
| V-11 | Payment callback: amount, currency (`BDT`), and transaction ID verified server-side | payments service |
| V-12 | Only verified operators create batches; only owners edit/update their batches | RBAC + service checks |
| V-13 | Profile fields non-empty strings with sensible length limits | users service |

---

## 7. Stock Management and Atomic Updates

**Invariant:** stock is deducted **only after successful server-side payment validation** — never on order creation, pending, or failed payment.

### 7.1 Atomic deduction (prevents overselling)

On a validated, non-duplicate success callback:

```
findOneAndUpdate(
  { _id: batchId,
    status: 'open',
    availableQuantityKg: { $gte: quantityKg } },
  { $inc: { availableQuantityKg: -quantityKg } }
)
```

- The condition `availableQuantityKg ≥ quantityKg` guarantees **one atomic check-and-decrement** — concurrent payments can never oversell.
- **No match** → batch is sold out or no longer open → the payment is **not** confirmed (order not set to `confirmed`/`paid`).
- Sold quantity is always derived: `soldQuantityKg = totalQuantityKg − availableQuantityKg` (never stored).

### 7.2 Idempotency (prevents double deduction)

- Unique sparse index on `payments.transactionId` — a replayed callback cannot create a second success record.
- The callback handler updates the **existing** attempt record; if the order is already `confirmed` / `paid`, it acknowledges and changes nothing.
- Result: **exactly one** stock deduction per successful payment, even with duplicate or delayed callbacks.

### 7.3 Failure and cancellation paths

| Event | Order | Payment record | Stock |
|---|---|---|---|
| Order created | `pending` / `unpaid` | `pending` (attempt record) | unchanged |
| Payment success | `confirmed` / `paid` | `success` (+ transactionId) | **decremented once** |
| Payment failed/cancelled | `failed` / `unpaid` | `failed` / `cancelled` | unchanged |
| Retry | `failed → pending` (same order) | new `pending` record | unchanged |
| Batch cancelled | `confirmed → cancelled`, `refund_pending` | untouched | restored not required (batch is cancelled; sold stock irrelevant) |
| Gateway unreachable | stays `pending` / `unpaid` | `pending` | unchanged |

---

*End of document — five collections only; derived from the approved Collection Overview and `docs/01`–`docs/04` decisions.*
