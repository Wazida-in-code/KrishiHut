# KrishiHut — User Flows

**Document:** `03-user-flows.md`
**Project:** KrishiHut — Farm-to-Home Harvest Pre-Order Platform
**Sources of truth:** `docs/01-project-overview.md`, `docs/02-requirements.md`

---

## 1. Introduction

This document describes the main user journeys for the three KrishiHut roles (Buyer, Operator, Admin), the alternative and error flows, and the role-based access rules. It is written for beginner-friendly understanding of how users move through the system.

**Key principles:**

- Exactly three roles: Buyer, Operator, Admin.
- Buyers across Bangladesh can register and order where delivery is available.
- Admin registration is not public.
- Operators must be verified before creating batches.
- Stock decreases only after successful payment validation.
- Buyers can retry payment until the harvest date.
- Only the owning Operator updates their batch status.
- No confirmed orders → batch can be deleted; confirmed orders → cancellation required instead.
- Batch cancellation triggers `refund_pending` for paid orders; actual refund processing is out of scope.
- AI page is publicly accessible; only logged-in users can chat; all logged-in roles can use it.

---

## 2. Buyer Journey

### 2.1 Registration & Login

1. Buyer opens the KrishiHut registration page.
2. Chooses the **Buyer** role (single role per account).
3. Enters email and password (min 8 chars, 1 uppercase, 1 lowercase).
4. Account is created; Buyer logs in immediately.
5. Buyer lands on the Buyer dashboard.

### 2.2 Browse & Discover Batches

1. Buyer browses open harvest batches.
2. Optionally searches by crop name.
3. Optionally filters by **crop** and/or **district**.
4. Optionally sorts: harvest date soonest (default), price low→high, price high→low.
5. Results paginate at **12 per page**.
6. Buyer opens a batch detail page: crop, district, harvest date, available quantity, price/kg, `minOrderKg`, delivery charge.

### 2.3 Place Pre-Order & Pay

1. Buyer enters the desired quantity in **whole kilograms**.
2. Server validates: batch is `open`, harvest date not passed, quantity ≥ `minOrderKg`, quantity ≤ available stock.
3. Order is created: status `pending`, payment status `unpaid`. **No stock deducted yet.**
4. Buyer is redirected to SSLCommerz Sandbox.
5. Server validates the payment callback.
6. **Success:** order → `confirmed`, payment → `paid`, **stock deducted once**.
7. Buyer returns to the order details page and can track the order (`confirmed → dispatched → delivered`).

### 2.4 Failed Payment & Retry

1. Payment fails or is cancelled → order → `failed`, payment stays `unpaid`. **Stock unchanged.**
2. Buyer can retry payment **for the same order** until the batch's harvest date (no duplicate order created).
3. On retry: order status `failed → pending`, payment remains `unpaid`.
4. On successful validation: order → `confirmed`, payment → `paid`, stock deducted.
5. If the buyer never retries: the order remains unchanged forever (even after harvest date). It never reserves or deducts stock. No expiry or cleanup exists.

### 2.5 Dashboard

Buyer dashboard shows: total orders, active orders (confirmed/dispatched), total kg purchased, total spent, next upcoming harvest, monthly spending chart, spending by crop name.

```mermaid
flowchart TD
    A[Register as Buyer] --> B[Login]
    B --> C[Buyer Dashboard]
    C --> D[Browse / Search / Filter / Sort batches]
    D --> E[Open batch detail]
    E --> F{Server validation:<br/>open? harvest date? qty range?}
    F -- Invalid --> G[Inline error - no order created]
    F -- Valid --> H[Order created: pending / unpaid]
    H --> I[SSLCommerz Sandbox]
    I -- Success --> J[confirmed / paid<br/>stock deducted once]
    J --> K[Order details page - track status]
    I -- Failed or cancelled --> L[failed / unpaid - stock unchanged]
    L --> M{Retry until harvest date?}
    M -- Yes, retry --> N[failed → pending - same order]
    N --> I
    M -- No --> O[Order stays abandoned<br/>no stock reserved]
```

---

## 3. Operator Journey

### 3.1 Registration & Verification

1. User opens registration and chooses the **Operator** role.
2. Enters account details plus farm/group information (name, district, etc.).
3. Account is created as **unverified**; user is redirected to the Operator dashboard.
4. Dashboard shows an **"Awaiting Verification"** notice.
5. Batch creation is blocked until Admin approves.

### 3.2 Create & Manage Batches (verified only)

1. Admin approves → `isVerified = true`.
2. Operator creates a harvest batch: crop (from active master list), district, harvest date, total quantity (kg), price/kg (BDT), `minOrderKg`, flat delivery charge (BDT).
3. Batch status = `open`; it becomes visible to buyers.
4. While `open`, the Operator can edit batch details — but total quantity can never drop below the quantity already sold.
5. Operator can delete the batch **only if it has no confirmed orders**; otherwise cancellation is required.
6. Operator views buyers and orders for their own batches only.

### 3.3 Status Updates (owner only)

1. `open → dispatched`: all confirmed orders of the batch become `dispatched`.
2. `dispatched → delivered`: all dispatched orders become `delivered`.
3. `delivered` is final.

### 3.4 Batch Cancellation (only while `open`)

1. Operator cancels an `open` batch.
2. Confirmed/paid orders → `cancelled`, payment → `refund_pending` (refund processing out of scope).
3. Pending/unpaid and failed orders → `cancelled` (never paid, no refund needed).
4. Dispatched/delivered orders cannot exist in an open batch, so they are unaffected.
5. `cancelled` is final.

### 3.5 Dashboard

Operator dashboard shows: total batches, open batches, total kg sold, total revenue (valid payments minus pending refunds), monthly revenue chart, revenue by crop name, and a verification notice when unverified.

```mermaid
flowchart TD
    A[Register as Operator] --> B[Dashboard: Awaiting Verification<br/>batch creation blocked]
    B --> C{Admin decision}
    C -- Approve --> D[Verified - create batch]
    C -- Reject --> E[Verification Rejected notice<br/>profile editable - no re-apply]
    E -.-> C
    D --> F[Batch: open - visible to buyers]
    F --> G[Receive pre-orders]
    G --> H{Owner action}
    H -- Edit while open --> F
    H -- Dispatch --> I[Batch: dispatched<br/>confirmed orders → dispatched]
    I -- Deliver --> J[Batch: delivered<br/>dispatched orders → delivered]
    H -- Cancel while open --> K[Batch: cancelled<br/>paid → cancelled/refund_pending<br/>pending & failed → cancelled]
    H -- Delete --> L{Confirmed orders?}
    L -- None --> M[Batch deleted]
    L -- Yes --> N[Cancellation required instead]
```

---

## 4. Admin Journey

### 4.1 Access

1. Admin logs in through a trusted, non-public account creation method.
2. Admin lands on the Admin dashboard.

### 4.2 Operator Verification

1. Open the pending verification list (new operator applications).
2. **Approve** → operator becomes verified and can create batches.
3. **Reject** (no reason required) → operator stays unverified, sees a "Verification Rejected" notice, can edit profile; no re-application mechanism — Admin may approve manually later.

### 4.3 Crop Management

1. Create a crop (name + optional image); it appears in operator batch forms.
2. Update crop name/image.
3. Delete a crop **only if no harvest batch uses it**.
4. If used by any batch → deletion blocked; Admin deactivates the crop instead (it disappears from new-batch forms; existing batches unaffected).

### 4.4 User Management

1. View all platform users with role and status.
2. Deactivate a user → login blocked with "Account deactivated" message; the user's batches, orders, and data remain unchanged.

### 4.5 Monitoring & Analytics

1. Monitor all harvest batches and transactions platform-wide.
2. View dashboard: total users, total operators (including count awaiting verification), total batches, total revenue (all valid payments), revenue by crop name, top farmer groups by revenue.

```mermaid
flowchart TD
    A[Trusted Admin login] --> B[Admin Dashboard]
    B --> C[Verify operators]
    C -- Approve --> D[Operator verified]
    C -- Reject --> E[Operator stays unverified]
    B --> F[Crop management]
    F --> G{Crop used by any batch?}
    G -- No --> H[Delete allowed]
    G -- Yes --> I[Delete blocked → deactivate]
    B --> J[Manage users<br/>deactivate blocks login, keeps data]
    B --> K[Monitor batches & transactions]
    B --> L[View analytics]
```

---

## 5. Alternative and Error Flows

| # | Situation | Behavior |
|---|---|---|
| 1 | Sold-out or expired batch (harvest date passed) | Order button disabled with a clear message explaining why ordering is unavailable. |
| 2 | Invalid quantity (below `minOrderKg` or above available stock) | Inline validation error; **no order is created**. |
| 3 | Deactivated user tries to login | Login prevented; "Account deactivated" message shown. |
| 4 | Payment gateway unreachable | Order stays `pending` / `unpaid`; buyer can retry later, subject to the harvest-date restriction. |
| 5 | Unverified Operator tries to create a batch | Blocked in UI and API; clear verification notice shown on the dashboard. |
| 6 | Buyer tries to access Operator/Admin routes | Blocked by RBAC (401/403), same in reverse for other roles. |
| 7 | Buyer views orders | Sees only their own orders. |
| 8 | Operator edits another operator's batch | Blocked — only the owning Operator can edit/update/delete. |
| 9 | Duplicate payment callback | Handled idempotently — no duplicate payment or stock deduction. |
| 10 | Guest sends a message on the AI page | Inline "Please log in to chat" prompt with a login link; no automatic redirect. After login, the guest returns to the AI page and can chat. |

---

## 6. Role-Based Access Rules

| Capability | Buyer | Operator | Admin |
|---|---|---|---|
| Register publicly (email + password) | ✅ | ✅ | ❌ (trusted method only) |
| Browse/search/filter/sort batches | ✅ | ✅ | ✅ |
| Place pre-order & pay | ✅ | ❌ | ❌ |
| View own orders / payment history | ✅ | — | — |
| View orders of own batches | ❌ | ✅ | ✅ (all) |
| Create/edit/delete own batches | ❌ | ✅ (verified, rules apply) | ❌ (monitor only) |
| Update own batch status / cancel | ❌ | ✅ (owner only) | ❌ |
| Delete batch | ❌ | ✅ (only with no confirmed orders) | ❌ |
| Crop CRUD | ❌ | ❌ | ✅ |
| Verify/reject operators | ❌ | ❌ | ✅ |
| Deactivate users / change roles | ❌ | ❌ | ✅ |
| View analytics dashboards | Own stats | Own stats | Platform-wide |
| Use AI Assistant (chat when logged in) | ✅ | ✅ | ✅ |
| View AI page (guest) | ✅ (view only, no chat) | — | — |
| Edit own profile (name, phone, district, address, password) | ✅ | ✅ (+ farm/group name) | — |
| Edit `isVerified` status | ❌ | ❌ (Admin only) | ✅ |

**Universal rules:**

- One role per account; users cannot self-change roles.
- Server-side validation and RBAC enforcement on every private route and resource.
- All amounts in BDT (৳); order totals calculated server-side only.

---

*End of document — derived from `docs/01-project-overview.md`, `docs/02-requirements.md`, and approved user-flow decisions.*
