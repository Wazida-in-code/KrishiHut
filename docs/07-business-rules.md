# KrishiHut — Business Rules

**Document:** `07-business-rules.md`
**Project:** KrishiHut — Farm-to-Home Harvest Pre-Order Platform
**Sources of truth:** `docs/01-project-overview.md` … `docs/06-api-contracts.md`

> Implementation-focused reference. Every rule below is enforced **server-side** unless stated otherwise.

---

## 1. User and Role Rules

| # | Rule |
|---|---|
| UR-01 | Exactly three roles exist: `user` (Buyer), `operator`, `admin`. |
| UR-02 | One role per account, chosen at registration. Users cannot change their own role; only Admin can. |
| UR-03 | Registration/login: email (valid, unique) + password (≥ 8 chars, ≥ 1 uppercase, ≥ 1 lowercase), handled by BetterAuth. |
| UR-04 | Admin accounts are created through a trusted method — no public Admin registration. |
| UR-05 | Admin deactivation (`isActive: false`) blocks login with "Account deactivated"; the user's batches, orders, and data remain unchanged. |
| UR-06 | Deactivated users cannot log in (FR-005). |
| UR-07 | Profile edits: all roles may edit `name`, `phone`, `district`, `address`; operators may also edit `farmName`. |
| UR-08 | Users can never edit `role`, `isVerified`, or `isActive`; those are Admin-controlled. |
| UR-09 | JWT role is read from the database at issuance; a role supplied by the frontend is never trusted. |
| UR-10 | Buyers see only their own orders; operators see only their own batches and related orders; Admin sees everything. |

---

## 2. Operator Verification Rules

| # | Rule |
|---|---|
| OV-01 | Operators register **unverified** (`isVerified: false`) and are redirected to a dashboard showing an "Awaiting Verification" notice. |
| OV-02 | Unverified operators **cannot create batches** — blocked in both UI and API (`403`). |
| OV-03 | Admin reviews pending applications and may **approve** (`isVerified: true`) or **reject** (stays `false`). No rejection reason is stored or required. |
| OV-04 | Rejected operators see a "Verification Rejected" notice, may edit their profile, and have **no re-application mechanism** — Admin can approve manually later. |
| OV-05 | Only Admin can modify `isVerified`. |
| OV-06 | Batch creation requires `isVerified: true` at the time of the request. |

---

## 3. Crop Management Rules

| # | Rule |
|---|---|
| CM-01 | Only Admin can create, update, or delete crops (full CRUD). |
| CM-02 | A crop contains only `name` (required) and `imageUrl` (optional) + system fields — **no category or description**. |
| CM-03 | Only **active** crops (`isActive: true`) can be selected for new batches; inactive crops are hidden from batch forms (existing batches unaffected). |
| CM-04 | A crop referenced by **any** batch **cannot be deleted** (`409`); Admin deactivates it instead. |
| CM-05 | Deactivation (`isActive: false`) is always allowed and is the alternative to blocked deletion. |
| CM-06 | Batch `cropId` must reference an existing, active crop at creation time. |

---

## 4. Harvest Batch Rules

| # | Rule |
|---|---|
| HB-01 | Only **verified operators** create batches; `operatorId` is taken from the authenticated token. |
| HB-02 | Required fields: `cropId`, `district`, `harvestDate`, `totalQuantityKg`, `pricePerKgBdt`, `minOrderKg`, `deliveryChargeBdt`. |
| HB-03 | `harvestDate` must be a valid **future** date at creation. |
| HB-04 | All money/quantity values are positive numbers in **BDT**; delivery charge may be 0; `minOrderKg ≤ totalQuantityKg`. |
| HB-05 | On creation: `availableQuantityKg = totalQuantityKg`, `status = 'open'`. |
| HB-06 | Editing is allowed **only while `status: 'open'`** (owner only); `dispatched`, `delivered`, `cancelled` are not editable. |
| HB-07 | `totalQuantityKg` can never be reduced below the sold quantity (`total − available`) → `409` otherwise. |
| HB-08 | Only the **owning operator** may edit, delete, or change the status of a batch; cross-operator attempts → `403`. |
| HB-09 | **Deletion** is allowed only when the batch has **zero confirmed orders**; otherwise cancellation is required (`409`). |
| HB-10 | Sold Out is a **display condition** (`availableQuantityKg === 0`), not a status value. |
| HB-11 | Public listing returns only `open` batches whose harvest date has not passed; sold-out batches remain visible with `soldOut: true`. |

---

## 5. Batch Status Transitions

| # | Rule |
|---|---|
| BS-01 | Allowed batch transitions: `open → dispatched → delivered`, and `open → cancelled`. |
| BS-02 | `delivered` and `cancelled` are **final** states. |
| BS-03 | Any other transition is rejected (`400`). |
| BS-04 | On **dispatch**: all `confirmed` orders of the batch become `dispatched`. |
| BS-05 | On **deliver**: all `dispatched` orders of the batch become `delivered`. |
| BS-06 | On **cancel** (only while `open`): see §9. |
| BS-07 | Status changes are performed only by the owning operator (Admin monitors but does not drive batch status). |

```mermaid
stateDiagram-v2
    [*] --> open
    open --> dispatched: dispatch
    dispatched --> delivered: deliver
    open --> cancelled: cancel
    delivered --> [*]
    cancelled --> [*]
```

---

## 6. Order Creation and Validation Rules

| # | Rule |
|---|---|
| OR-01 | Only authenticated **Buyers** (`role: 'user'`) create orders; guests → `401`, other roles → `403`. |
| OR-02 | Target batch must be `status: 'open'` and `harvestDate` must not have passed. |
| OR-03 | `quantityKg` must be a **positive whole number**, ≥ batch `minOrderKg`, ≤ batch `availableQuantityKg` — validated server-side; invalid → `400`, sold out → `409`. |
| OR-04 | The total is calculated **only on the server**: `totalAmountBdt = quantityKg × pricePerKgSnapshot + deliveryChargeSnapshot`. Client prices/totals are never trusted. |
| OR-05 | The order stores **price snapshots** (`pricePerKgSnapshot`, `deliveryChargeSnapshot`, `totalAmountBdt`) at creation; they **never change**, even if the operator later edits the batch. |
| OR-06 | New orders start as `status: 'pending'`, `paymentStatus: 'unpaid'`. **No stock deduction at creation.** |
| OR-07 | Order creation and the **first payment initiation happen in one call** (`POST /api/orders`) — one order, first payment attempt, gateway URL returned. |
| OR-08 | Allowed order transitions: `pending → confirmed → dispatched → delivered`, `pending → failed`, `confirmed → cancelled`, and retry `failed → pending`. |
| OR-09 | Buyers **cannot** cancel a confirmed/paid order and cannot trigger refunds; no buyer-side cancel/refund action exists. |
| OR-10 | Abandoned `pending`/`unpaid` orders remain unchanged forever (even after harvest date); they never reserve or deduct stock; no expiry/cleanup exists. |
| OR-11 | Order and payment statuses are tracked **separately** (`status` vs `paymentStatus`). |

---

## 7. Payment and Retry Rules

| # | Rule |
|---|---|
| PR-01 | SSLCommerz **Sandbox** only; BDT only; Stripe only as an instructor-approved fallback (never both). |
| PR-02 | One `payments` record is created **per attempt** at initiation (`status: 'pending'`); the callback updates that same record to `success` / `failed` / `cancelled`. |
| PR-03 | **Retry** (`POST /api/orders/:id/pay`) reuses the **same order** (`failed → pending`, still `unpaid`) and creates a **new payment attempt record** — never a duplicate order. |
| PR-04 | Retry is blocked if the order is already paid or the batch harvest date has passed (`409`). |
| PR-05 | **IPN (`POST /api/payments/ipn`) is the only authoritative path** that confirms payment and deducts stock. Browser redirects (`success`/`fail`/`cancel`) only redirect the user — they **never** write payment state. |
| PR-06 | IPN validation (server-side): amount, currency (`BDT`), and transaction ID must match the stored attempt/order. |
| PR-07 | **Idempotency:** a duplicate/already-processed IPN is acknowledged with **no changes** — no second stock deduction, no duplicate payment record (unique sparse `transactionId` index as guard). |
| PR-08 | Success → payment record `success` + `transactionId`, order `confirmed` / `paid`, stock deducted once (§8). |
| PR-09 | Failure/cancel → payment record `failed`/`cancelled`, order `failed`, payment stays `unpaid`, **stock unchanged**; buyer may retry until harvest date. |
| PR-10 | If the gateway is unreachable, the order stays `pending`/`unpaid` and can be retried later (`502` on initiation). |
| PR-11 | Order `paymentStatus` values: `unpaid`, `paid`, `refund_pending` — updated only by the payment/batch-cancel flows. |
| PR-12 | Transaction records store: `orderId`, `batchId`, `amountBdt`, `currency: 'BDT'`, `transactionId`, `status`, timestamps. |

---

## 8. Stock Management and Overselling Prevention

| # | Rule |
|---|---|
| SK-01 | Stock (`availableQuantityKg`) is deducted **only after successful server-side payment validation** — never on order creation, pending, or failed payment. |
| SK-02 | Deduction is a single **atomic** operation: `findOneAndUpdate({ _id, status: 'open', availableQuantityKg: { $gte: quantityKg } }, { $inc: { availableQuantityKg: -quantityKg } })`. |
| SK-03 | The `$gte` condition guarantees check-and-decrement happen atomically — **concurrent payments can never oversell**. |
| SK-04 | If no match (sold out or batch not open), the payment is **not confirmed** and the order is not set to `confirmed`/`paid`. |
| SK-05 | Sold quantity is always **derived**: `soldQuantityKg = totalQuantityKg − availableQuantityKg` — never stored. |
| SK-06 | Exactly **one** stock deduction per successful payment, even with duplicate or delayed callbacks (PR-07). |
| SK-07 | `totalQuantityKg` edits are validated against sold quantity (HB-07) so capacity can never be reduced below what is sold. |
| SK-08 | Stock is **not restored** when a batch is cancelled — the batch is final and no longer sellable. |

---

## 9. Batch Cancellation and Refund Rules

| # | Rule |
|---|---|
| BC-01 | Cancellation is allowed **only while the batch is `open`** (owner operator only). |
| BC-02 | `confirmed` + paid orders → `status: 'cancelled'`, `paymentStatus: 'refund_pending'`. |
| BC-03 | `pending`/`unpaid` and `failed` orders → `status: 'cancelled'` (never paid → **no refund needed**; payment status stays `unpaid`). |
| BC-04 | `dispatched`/`delivered` orders cannot exist in an open batch, so they are unaffected. |
| BC-05 | `cancelled` is a final batch status. |
| BC-06 | **Actual refund processing is out of scope** — `refund_pending` is a tracked status only; no money movement in the platform. |
| BC-07 | Orders of **other** batches are never affected by a cancellation. |
| BC-08 | Batch with confirmed orders cannot be deleted (HB-09) — cancellation is the required path. |

---

## 10. Dashboard Calculation Rules

| # | Rule |
|---|---|
| DB-01 | All dashboard figures use **stored order price snapshots** and orders with `paymentStatus: 'paid'` — **never** current batch prices. |
| DB-02 | `refund_pending` and `unpaid` orders are excluded from spending/revenue totals. |

**Buyer dashboard** (own data only):

| Metric | Calculation |
|---|---|
| Total orders | Count of the buyer's orders (all statuses). |
| Active orders | Count with `status ∈ {confirmed, dispatched}`. |
| Total kg purchased | Sum of `quantityKg` over **paid** orders. |
| Total spent | Sum of `totalAmountBdt` over **paid** orders only (exclude `unpaid`, `refund_pending`). |
| Next upcoming harvest | Earliest upcoming `harvestDate` among the buyer's **own active orders** (`confirmed`/`dispatched`) — **not** platform-wide batches. |
| Monthly spending | Paid orders grouped by month (BDT). |
| Spending by crop | Paid orders grouped by **crop name**. |

**Operator dashboard** (own batches only):

| Metric | Calculation |
|---|---|
| Total / open batches | Count of the operator's batches; open = `status: 'open'`. |
| Total kg sold | Sum of `quantityKg` over the operator's paid orders (equivalently Σ `total − available` across batches). |
| Total revenue | Success payments on own orders **minus** pending refunds (`refund_pending`). |
| Monthly revenue | Success payments grouped by month. |
| Revenue by crop | Grouped by **crop name** (not category). |
| Verification notice | Shown when `isVerified: false`. |

**Admin dashboard** (platform-wide):

| Metric | Calculation |
|---|---|
| Total users | Count of all users. |
| Total operators (+ pending) | Count of `role: 'operator'`, plus count of unverified operators awaiting verification. |
| Total batches | Count of all batches. |
| Total revenue | Sum of all **success** payments platform-wide. |
| Revenue by crop | Grouped by **crop name**. |
| Top farmer groups | Operators ranked by success-payment revenue (descending). |

---

*End of document — consolidated business rules from `docs/01`–`docs/06`; no new rules invented.*
