# KrishiHut — Database Design

**Document:** `05-database-design.md`
**Project:** KrishiHut — Farm-to-Home Harvest Pre-Order Platform
**Sources of truth:** `docs/01-project-overview.md`, `docs/02-requirements.md`, `docs/03-user-flows.md`, `docs/04-system-architecture.md`

---

## 1. Database Overview

KrishiHut uses a **single MongoDB database** accessed through **Mongoose** in the Express backend.

- Authentication (registration, login, sessions) is handled by **BetterAuth**; this document defines the **application collections only**.
- Application data is stored in **exactly five collections**: `users`, `crops`, `batches`, `orders`, `payments`.
- All amounts are **BDT (৳)** — no multi-currency fields (`payments.currency` is always `BDT`).
- All writes (totals, stock, status changes) happen **server-side**; client-supplied prices or roles are never trusted.
- Stock (`availableKg`) is deducted **only after successful server-side payment validation**, using conditional MongoDB updates to prevent overselling.
- Snapshot fields (`cropName`, `category`, `operatorName`, `operatorEmail`, `farmName`, `batchTitle`, `image`, `harvestDate`, `buyerName`, `buyerEmail`, `pricePerKg`, `deliveryCharge`, …) are **copied at creation time** so historical records never change when the source document is edited.

---

## 2. Collection Overview

| Collection | Created / Updated By | Primary Purpose |
|---|---|---|
| `users` | User registration / profile updates / Admin | Every account, its role and profile; operators also have a farm name and verified flag |
| `crops` | Admin (full CRUD) | Master list of crops (with category, season, image) that batches are created from |
| `batches` | Created and managed by a verified Operator | One upcoming harvest of one crop, with kg capacity, price and copied crop/operator details |
| `orders` | Created by a Buyer; status follows the batch | A buyer's pre-order of N kg from one batch (with full copied snapshot fields) |
| `payments` | Created by the SSLCommerz payment flow | One record per payment (`VALID`, `FAILED` or `CANCELLED`) |

---

## 3. Detailed Collection Schemas

### 3.1 `users`

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | Auto generated |
| `name` | String | ✅ | — | Display name |
| `email` | String | ✅ | — | Unique login email |
| `emailVerified` | Boolean | ✅ | `false` | BetterAuth core field — maintained by BetterAuth |
| `image` | String | optional | — | Basic profile image, uploaded through ImgBB or any image host |
| `role` | String — `'user' \| 'operator' \| 'admin'` | ✅ | `'user'` | Chosen at registration; users cannot self-change; only Admin can change it |
| `phone` | String | optional | — | Contact number |
| `district` | String | optional | — | One of the 64 districts of Bangladesh |
| `address` | String | optional | — | Delivery address (for users) or farm address (for operators) |
| `farmName` | String | optional | — | Operators only, e.g. "Barind Mango Farm" |
| `isVerified` | Boolean | ✅ | `false` | Operators only; `false` on register; Admin sets it to `true` |
| `createdAt` | Date | auto | now | Account creation time |
| `updatedAt` | Date | auto | now | BetterAuth core field — last update time |

> The password hash is **not** stored on this document — BetterAuth keeps it in the `accounts` collection (plaintext passwords are never stored anywhere).

#### Illustrative Document

```json
{
  "_id": { "$oid": "691f1c2a4f8e5b0012345001" },
  "name": "Rahim Uddin",
  "email": "rahim@example.com",
  "image": "https://example.com/rahim.jpg",
  "role": "operator",
  "phone": "01712345678",
  "district": "Rajshahi",
  "address": "Paba, Rajshahi",
  "farmName": "Barind Mango Farm",
  "isVerified": true,
  "createdAt": { "$date": "2026-11-28T09:00:00Z" }
}
```

**Validation rules:**

- Email format valid and unique; password rules (≥ 8 chars, ≥ 1 uppercase, ≥ 1 lowercase) enforced by BetterAuth.
- `role` is read from the database when issuing a JWT — never from frontend input.
- Only Admin may modify `role` and `isVerified`.
- Operators may edit `name`, `phone`, `district`, `address`, `farmName` — never `isVerified`.
- Admin accounts are created through a trusted method (not public registration).

---

### 3.2 `crops`

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | Referenced by batches |
| `name` | String | ✅ | — | Unique, e.g. "Himsagar Mango" |
| `category` | String — `'Fruit' \| 'Vegetable' \| 'Rice & Grain' \| 'Fish' \| 'Honey & Dairy' \| 'Spice'` | ✅ | — | Crop category |
| `image` | String | optional | — | Crop image URL |
| `season` | String | optional | — | e.g. "May to July" |
| `description` | String | optional | — | Short description |
| `isActive` | Boolean | ✅ | `true` | Inactive crops cannot be used for new batches |
| `createdAt` | Date | auto | now | Creation time |

#### Illustrative Document

```json
{
  "_id": { "$oid": "691f1c2a4f8e5b0012345002" },
  "name": "Himsagar Mango",
  "category": "Fruit",
  "image": "https://example.com/himsagar-mango.jpg",
  "season": "May to July",
  "description": "Fresh and naturally sweet Himsagar mango.",
  "isActive": true,
  "createdAt": { "$date": "2026-11-28T09:00:00Z" }
}
```

**Relationships:** `crops 1—N batches`

**Validation rules:**

- Admin-only full CRUD.
- `name` is unique.
- A crop **cannot be deleted** while referenced by any batch — Admin deactivates it instead (`isActive: false`).
- Only `isActive: true` crops are selectable for new batches.

---

### 3.3 `batches`

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | Auto generated |
| `cropId` | ObjectId → `crops` | ✅ | — | Reference to crops; must reference an existing, active crop |
| `cropName` | String | ✅ | — | Copied from the crop |
| `category` | String | ✅ | — | Copied from the crop |
| `title` | String | ✅ | — | e.g. "Rajshahi Himsagar Mango, early harvest" |
| `description` | String | optional | — | Details about the farm, quality and packing |
| `image` | String | optional | — | Batch image URL |
| `district` | String | ✅ | — | Where it is grown |
| `harvestDate` | Date | ✅ | — | Expected harvest date; orders close on this date; must be a valid future date at creation |
| `totalKg` | Number | ✅ | — | Total kg offered |
| `availableKg` | Number | ✅ | `= totalKg` | Starts equal to `totalKg`; goes down after each validated payment |
| `pricePerKg` | Number | ✅ | — | Price in BDT |
| `minOrderKg` | Number | ✅ | — | Smallest order allowed, e.g. 5; ≤ `totalKg` |
| `deliveryCharge` | Number | ✅ | — | Flat delivery charge per order in BDT (0 allowed) |
| `status` | String — `'open' \| 'dispatched' \| 'delivered' \| 'cancelled'` | ✅ | `'open'` | Sold Out is a display condition, **not** a status |
| `operatorName` | String | ✅ | — | Copied from the logged-in operator |
| `operatorEmail` | String | ✅ | — | Copied from the logged-in operator (owner) |
| `farmName` | String | ✅ | — | Copied from the logged-in operator |
| `createdAt` | Date | auto | now | Creation time |

#### Illustrative Document

```json
{
  "_id": { "$oid": "691f1c2a4f8e5b0012345003" },
  "cropId": { "$oid": "691f1c2a4f8e5b0012345002" },
  "cropName": "Himsagar Mango",
  "category": "Fruit",
  "title": "Rajshahi Himsagar Mango, early harvest",
  "description": "Fresh farm-grown Himsagar mangoes with careful packaging.",
  "image": "https://example.com/mango-batch.jpg",
  "district": "Rajshahi",
  "harvestDate": { "$date": "2027-05-20T00:00:00Z" },
  "totalKg": 500,
  "availableKg": 500,
  "pricePerKg": 120,
  "minOrderKg": 5,
  "deliveryCharge": 100,
  "status": "open",
  "operatorName": "Rahim Uddin",
  "operatorEmail": "rahim@example.com",
  "farmName": "Barind Mango Farm",
  "createdAt": { "$date": "2026-11-28T09:00:00Z" }
}
```

**Relationships:** `batches N—1 crops` · `batches 1—N orders` · `batches 1—N payments`

**Validation rules:**

- Only verified operators (`isVerified: true`) may create batches.
- Editable only while `status: 'open'`; `delivered` and `cancelled` are final.
- `totalKg - availableKg` = sold quantity (derived; **never stored**).
- New `totalKg` ≥ sold quantity (BR-005).
- `minOrderKg` ≤ `totalKg`; all money/quantity values positive (delivery charge may be 0).
- Status transitions whitelist: `open → dispatched → delivered`, `open → cancelled`; owner-only (`operatorEmail` must match the logged-in operator).
- Delete allowed only when no confirmed orders exist; otherwise cancellation is required.
- Sold Out displayed when `availableKg === 0`.

---

### 3.4 `orders`

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | Auto generated |
| `batchId` | ObjectId → `batches` | ✅ | — | Reference to batches |
| `batchTitle` | Mixed | ✅ | — | Copied from the batch |
| `cropName` | Mixed | ✅ | — | Copied from the batch |
| `image` | Mixed | optional | — | Copied from the batch |
| `harvestDate` | Mixed | ✅ | — | Copied from the batch |
| `operatorEmail` | String | ✅ | — | Copied from the batch |
| `farmName` | String | ✅ | — | Copied from the batch |
| `buyerName` | String | ✅ | — | From the logged-in user |
| `buyerEmail` | String | ✅ | — | From the logged-in user |
| `buyerPhone` | String | ✅ | — | From the order form |
| `deliveryAddress` | String | ✅ | — | From the order form |
| `deliveryDistrict` | String | ✅ | — | From the order form |
| `quantityKg` | Number | ✅ | — | Kg ordered; whole number, ≥ `minOrderKg`, ≤ `availableKg` at validation time |
| `pricePerKg` | Number | ✅ | — | Copied from the batch at order time — **never changes** |
| `deliveryCharge` | Number | ✅ | — | Copied from the batch at order time — **never changes** |
| `totalAmount` | Number | ✅ | — | Calculated on the server: `quantityKg × pricePerKg + deliveryCharge` |
| `status` | String — `'pending' \| 'confirmed' \| 'dispatched' \| 'delivered' \| 'failed' \| 'cancelled'` | ✅ | `'pending'` | Whitelisted transitions only |
| `paymentStatus` | String — `'unpaid' \| 'paid' \| 'refund_pending'` | ✅ | `'unpaid'` | Tracked separately from order status |
| `tranId` | String | ✅ | — | Unique transaction ID sent to SSLCOMMERZ |
| `createdAt` | Date | auto | now | Order time |

#### Illustrative Document

```json
{
  "_id": { "$oid": "691f1c2a4f8e5b0012345004" },
  "batchId": { "$oid": "691f1c2a4f8e5b0012345003" },
  "batchTitle": "Rajshahi Himsagar Mango, early harvest",
  "cropName": "Himsagar Mango",
  "image": "https://example.com/mango-batch.jpg",
  "harvestDate": { "$date": "2027-05-20T00:00:00Z" },
  "operatorEmail": "rahim@example.com",
  "farmName": "Barind Mango Farm",
  "buyerName": "Karim Ahmed",
  "buyerEmail": "karim@example.com",
  "buyerPhone": "01812345678",
  "deliveryAddress": "Dhanmondi, Dhaka",
  "deliveryDistrict": "Dhaka",
  "quantityKg": 10,
  "pricePerKg": 120,
  "deliveryCharge": 100,
  "totalAmount": 1300,
  "status": "confirmed",
  "paymentStatus": "paid",
  "tranId": "KH202611280001",
  "createdAt": { "$date": "2026-11-28T10:00:00Z" }
}
```

**Status transitions (whitelist):**

- `pending → confirmed → dispatched → delivered`
- `pending → failed` (payment failed/cancelled)
- `confirmed → cancelled` (batch cancelled by operator)
- Retry path: `failed → pending` (same order, new payment attempt — **no duplicate orders**)
- Batch cancel sets `confirmed → cancelled` with `paymentStatus: refund_pending`

**Validation rules:**

- Placed only by authenticated buyers on `open` batches before the harvest date.
- Quantity validated **server-side**: positive whole number, ≥ `minOrderKg`, ≤ `availableKg`.
- `totalAmount` calculated **server-side** only; client prices/totals never trusted.
- Snapshot fields (`pricePerKg`, `deliveryCharge`, copied batch/user details) never update if the batch is later edited.
- Dashboards (buyer spending, operator revenue) read **`paid` orders + stored snapshots**, not current batch prices.
- Buyers cannot cancel confirmed/paid orders; no buyer-side refund action exists.

---

### 3.5 `payments`

**One record per transaction.**

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | — | Auto generated |
| `orderId` | ObjectId → `orders` | ✅ | — | The paid order |
| `batchId` | ObjectId → `batches` | ✅ | — | Its batch |
| `tranId` | String | ✅ | — | Same as the order's `tranId` |
| `valId` | String | on valid payment | — | SSLCOMMERZ validation ID (valid payments only) |
| `amount` | Number | ✅ | — | Amount in BDT; validated against the order total |
| `currency` | String | ✅ | `'BDT'` | Only BDT supported |
| `status` | String — `'VALID' \| 'FAILED' \| 'CANCELLED'` | ✅ | — | Result returned by SSLCOMMERZ |
| `cardType` | String | ✅ | — | Payment method returned by SSLCOMMERZ (e.g. bKash, VISA) |
| `buyerEmail` | String | ✅ | — | Copied for history and analytics |
| `operatorEmail` | String | ✅ | — | Copied for history and analytics |
| `cropName` | String | ✅ | — | Copied for history and analytics |
| `createdAt` | Date | auto | now | Transaction time |

#### Illustrative Document

```json
{
  "_id": { "$oid": "691f1c2a4f8e5b0012345005" },
  "orderId": { "$oid": "691f1c2a4f8e5b0012345004" },
  "batchId": { "$oid": "691f1c2a4f8e5b0012345003" },
  "tranId": "KH202611280001",
  "valId": "VAL202611280001",
  "amount": 1300,
  "currency": "BDT",
  "status": "VALID",
  "cardType": "bKash",
  "buyerEmail": "karim@example.com",
  "operatorEmail": "rahim@example.com",
  "cropName": "Himsagar Mango",
  "createdAt": { "$date": "2026-11-28T10:05:00Z" }
}
```

**Relationships:** `payments N—1 orders` · `payments N—1 batches`

**Validation rules:**

- Callback validated server-side: `amount`, `currency` (`BDT`), and `tranId`/`valId` match the stored order — duplicate callbacks processed **once** (idempotent).
- Order's `paymentStatus` (`unpaid`/`paid`/`refund_pending`) lives on the **order**, not here.
- Only `status: 'VALID'` contributes to revenue/spending totals and triggers stock deduction.
- `refund_pending` orders are never counted as valid revenue (operator revenue = `VALID` payments minus pending refunds).

---

## 4. Collection Relationships

```mermaid
erDiagram
    crops ||--o{ batches : "referenced by"
    batches ||--o{ orders : "contains"
    orders ||--o{ payments : "attempts for"
    batches ||--o{ payments : "referenced by"
```

| Relationship | Cardinality | Link field |
|---|---|---|
| crops → batches | 1—N | `batches.cropId` |
| batches → orders | 1—N | `orders.batchId` |
| orders → payments | 1—N | `payments.orderId` |
| batches → payments | 1—N | `payments.batchId` |

Ownership and buyer attribution are stored as **copied strings** (`operatorName` / `operatorEmail` / `farmName` on batches; `buyerName` / `buyerEmail` on orders) rather than foreign keys.

---

## 5. MongoDB Indexes

| Collection | Index | Purpose |
|---|---|---|
| `users` | `email` (unique) | Login lookup |
| `users` | `role` | Role-based queries (verification lists, admin stats) |
| `crops` | `name` (unique) | Fast crop lookup/search |
| `crops` | `isActive` | Active crop dropdowns |
| `batches` | `{ status: 1, harvestDate: 1 }` | Buyer listing: open batches sorted by harvest date |
| `batches` | `operatorEmail` | Operator dashboard / my-batches queries |
| `batches` | `cropId` | Filter batches by crop |
| `batches` | `district` | Filter batches by district |
| `orders` | `{ buyerEmail: 1, createdAt: -1 }` | Buyer order history, newest first |
| `orders` | `{ batchId: 1, status: 1 }` | Operator's orders per batch; cascade status updates |
| `orders` | `tranId` (unique) | Unique SSLCOMMERZ transaction ID per order |
| `orders` | `status` | Status filters and dashboard counts |
| `payments` | `orderId` | Order payment history / retry lookups |
| `payments` | `status` | Revenue calculations (`VALID` only) |
| `payments` | `tranId` (unique) | **Idempotency guard** — duplicate callbacks can't insert twice |

> **BetterAuth index ownership:** BetterAuth's MongoDB adapter creates and maintains the indexes on the auth collections itself — the unique `users.email` index, the `users.role` index (declared in BetterAuth's field configuration), and its internal `sessions`/`accounts` indexes. Application code must **never** create these again: a duplicate `createIndex` call with a different index name conflicts with the adapter's indexes.

---

## 6. Important Data Validation Rules

| # | Rule | Where enforced |
|---|---|---|
| V-01 | Email valid + unique; password ≥ 8 chars, 1 uppercase, 1 lowercase | BetterAuth |
| V-02 | Role read from DB at JWT issuance; frontend role never trusted | `auth` module |
| V-03 | Order quantity: positive **whole number**, ≥ `minOrderKg`, ≤ `availableKg` | orders service (server-side) |
| V-04 | `totalAmount = quantityKg × pricePerKg + deliveryCharge` — computed only on server | orders service |
| V-05 | Harvest date must be a valid **future** date when creating a batch | batches service |
| V-06 | `totalKg` edit ≥ sold (`totalKg − availableKg`) | batches service |
| V-07 | Batch `cropId` must reference an existing **active** crop | batches service |
| V-08 | Status transitions limited to whitelists (orders + batches); invalid transitions rejected | services |
| V-09 | Crop deletion blocked while referenced by any batch → deactivate instead | crops service |
| V-10 | Batch deletion blocked when confirmed orders exist → cancellation required | batches service |
| V-11 | Payment callback: `amount`, currency (`BDT`), `tranId`/`valId` verified server-side | payments service |
| V-12 | Only verified operators create batches; only owners (`operatorEmail`) edit/update their batches | RBAC + service checks |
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
    availableKg: { $gte: quantityKg } },
  { $inc: { availableKg: -quantityKg } }
)
```

- The condition `availableKg ≥ quantityKg` guarantees **one atomic check-and-decrement** — concurrent payments can never oversell.
- **No match** → batch is sold out or no longer open → the payment is **not** confirmed (order not set to `confirmed`/`paid`).
- Sold quantity is always derived: `soldKg = totalKg − availableKg` (never stored).

### 7.2 Idempotency (prevents double deduction)

- Unique index on `payments.tranId` — a replayed callback cannot create a second `VALID` record.
- The callback handler updates the **existing** transaction record; if the order is already `confirmed` / `paid`, it acknowledges and changes nothing.
- Result: **exactly one** stock deduction per successful payment, even with duplicate or delayed callbacks.

### 7.3 Failure and cancellation paths

| Event | Order | Payment record | Stock |
|---|---|---|---|
| Order created (`tranId` issued) | `pending` / `unpaid` | none yet | unchanged |
| Payment success (`VALID`) | `confirmed` / `paid` | `VALID` (+ `valId`, `cardType`) | **decremented once** |
| Payment failed | `failed` / `unpaid` | `FAILED` | unchanged |
| Payment cancelled | `failed` / `unpaid` | `CANCELLED` | unchanged |
| Retry | `failed → pending` (same order, same `tranId`) | new record on next attempt | unchanged |
| Batch cancelled | `confirmed → cancelled`, `refund_pending` | untouched | not restored (batch is cancelled; sold stock irrelevant) |
| Gateway unreachable | stays `pending` / `unpaid` | none | unchanged |

---

*End of document — five collections only (`users`, `crops`, `batches`, `orders`, `payments`); fields exactly as specified.*
