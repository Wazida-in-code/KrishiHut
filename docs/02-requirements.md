# KrishiHut — Software Requirements Specification (SRS)

**Document:** `02-requirements.md`
**Project:** KrishiHut — Farm-to-Home Harvest Pre-Order Platform
**Source of truth:** `docs/01-project-overview.md`
**Type:** Academic full-stack assignment

---

## 1. Introduction

### 1.1 Purpose

This document specifies the functional and non-functional requirements for KrishiHut. It is the basis for design, development, and acceptance testing of the assignment deliverable.

### 1.2 Scope

KrishiHut connects verified farmer groups with buyers across Bangladesh through harvest pre-ordering. Farmers publish upcoming harvest batches; buyers pre-order quantities in kilograms and pay online via SSLCommerz sandbox.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| **Batch** | A harvest batch published by an Operator (crop, quantity, harvest date, district, price/kg, min order kg, delivery charge). |
| **Pre-order** | An order placed and paid for before the harvest date. |
| **RBAC** | Role-Based Access Control — permissions based on Buyer, Operator, Admin roles. |
| **BDT** | Bangladeshi Taka (৳), the only supported currency. |

### 1.4 Technology Constraints

Next.js (App Router) + TypeScript · ShadCn · Tailwind CSS · Motion · BetterAuth (MongoDB adapter) · JWT + RBAC · Node.js + Express.js + TypeScript (modular MVC) · MongoDB + Mongoose · SSLCommerz Sandbox · Google Gemini API.

---

## 2. Project Scope

### 2.1 In Scope

- Authentication and role-based user management.
- Operator verification by Admin.
- Crop management (Admin).
- Harvest batch management (Operator).
- Batch discovery: search, filter, sort, pagination.
- Pre-ordering with business-rule validation.
- SSLCommerz sandbox payment with server-side validation.
- Order and batch status workflows.
- Role-based dashboards with statistics and charts.
- Google Gemini AI assistant page.
- Profile management.

### 2.2 Out of Scope

- Email/SMS/in-app notifications.
- Actual refund processing.
- Delivery logistics, courier integration, real-time tracking, delivery scheduling.
- Multi-language support.
- Advanced analytics beyond required dashboard statistics.
- Additional payment methods (Stripe only as an instructor-approved fallback — never both).
- Rate limiting, OAuth, guest checkout, multi-admin management.
- Production infrastructure and complex optimizations.

---

## 3. User Roles

| Role | Description |
|---|---|
| **Buyer (User)** | Registered person who browses batches, pre-orders, pays, and tracks orders. |
| **Operator (Farmer Group)** | Verified farmer group that publishes and manages harvest batches and their orders. |
| **Admin** | Platform manager: crops, operator verification, users, monitoring, analytics. |

One account holds exactly one role, chosen at registration. Users cannot change their own role; only Admin can change it. Admin accounts are created through a trusted method (no public registration).

---

## 4. Functional Requirements (FR)

### 4.1 Authentication & Authorization

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-001 | The system shall allow registration with email and password, with the user choosing either Buyer or Operator. | Buyer, Operator | Account created with the selected role; role cannot be changed by the user. |
| FR-002 | The system shall enforce password rules: minimum 8 characters, at least 1 uppercase, 1 lowercase letter. | Buyer, Operator | Registration/password update rejected if any rule is violated. |
| FR-003 | The system shall authenticate users via email and password using BetterAuth with default session settings. | All | Valid credentials grant access; invalid credentials are rejected. |
| FR-004 | The system shall restrict private routes and role-specific resources using JWT-based RBAC. | All | A Buyer cannot access Operator/Admin routes or resources, and vice versa. |
| FR-005 | The system shall block deactivated users from logging in. | All | Deactivated account login attempt fails with a clear message. |

### 4.2 Profile Management

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-006 | The system shall allow users to edit name, phone, district, and address. | Buyer, Operator | Saved values appear on next load. |
| FR-007 | The system shall allow Operators to additionally edit their Farm/Group Name. | Operator | Saved value updates the operator profile. |
| FR-008 | The system shall allow users to update their password through account settings using the password rules of FR-002. | Buyer, Operator | Old password required; new password validated. |
| FR-009 | The system shall prevent Operators from editing their `isVerified` status. | Operator | No UI/API path allows the Operator to change verification status. |

### 4.3 Admin — Users & Operator Verification

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-010 | The system shall allow Admin to approve or reject operator verification applications (no rejection reason required). | Admin | Status changes to verified/rejected accordingly; only Admin can do this. |
| FR-011 | The system shall allow Admin to deactivate any user account. | Admin | Deactivated user cannot log in; their batches, orders, and data remain unchanged. |
| FR-012 | The system shall allow Admin to view and manage all platform users. | Admin | User list displays with role and status; Admin actions work. |

### 4.4 Admin — Crop Management

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-013 | The system shall allow Admin to create, view, update, and delete crops. A crop record contains a name and an optional image. | Admin | CRUD operations succeed; crop appears in the operator's batch-creation list. |
| FR-014 | The system shall prevent deletion of a crop that is used in any harvest batch; Admin can deactivate it instead. | Admin | Delete attempt on a referenced crop fails with a clear message; deactivate succeeds. |
| FR-015 | The system shall allow Admin to deactivate a crop so it is no longer selectable for new batches. | Admin | Deactivated crop does not appear in new-batch forms; existing batches unaffected. |

### 4.5 Operator — Harvest Batch Management

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-016 | The system shall allow only verified Operators to create harvest batches. | Operator | Unverified Operator cannot create a batch (blocked in UI and API). |
| FR-017 | The system shall collect the following batch fields: crop (from master list), district, harvest date, total quantity (kg), price per kg (BDT), `minOrderKg`, and flat delivery charge (BDT). | Operator | All fields saved and visible to buyers. |
| FR-018 | The system shall allow Operators to edit a batch only while its status is `open`. | Operator | Edit blocked for `dispatched`, `delivered`, `cancelled`. |
| FR-019 | The system shall prevent reducing total batch quantity below the quantity already sold. | Operator | Attempt to set quantity below sold quantity is rejected. |
| FR-020 | The system shall allow the owning Operator to update batch status through `open → dispatched → delivered`, or `open → cancelled`. | Operator | Only valid transitions succeed; only the owner can perform them. |
| FR-021 | The system shall allow Operators to delete a batch only if it has no confirmed orders; otherwise cancellation is required. | Operator | Delete fails with confirmed orders; succeeds with none. |
| FR-022 | The system shall display a **Sold Out** label when a batch's available quantity reaches zero. | Buyer | Label appears on listing and detail pages; batch status remains `open`. |
| FR-023 | The system shall prevent editing batches belonging to another Operator. | Operator | Cross-operator edit/delete attempts are rejected. |

### 4.6 Buyer — Batch Discovery

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-024 | The system shall allow buyers to browse and search upcoming/open harvest batches. | Buyer | Search by keyword (crop name) returns matching open batches. |
| FR-025 | The system shall support filtering batches by crop and district. | Buyer | Applying filters narrows results correctly; clearing restores full list. |
| FR-026 | The system shall support sorting by harvest date (soonest first, default), price low→high, and price high→low. | Buyer | Selected sort order applies to results. |
| FR-027 | The system shall paginate batch listings at 12 items per page. | Buyer | Page 2 shows the next 12 items; navigation works. |
| FR-028 | The system shall display batch details including crop, district, harvest date, available quantity, price/kg, `minOrderKg`, and delivery charge. | Buyer | All values match the Operator's data. |

### 4.7 Buyer — Pre-Order & Payment

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-029 | The system shall allow only authenticated buyers to place pre-orders, and only on `open` batches before the harvest date. | Buyer | Guests and closed/expired batches cannot be ordered. |
| FR-030 | The system shall validate order quantity: whole number of kilograms, positive, ≥ `minOrderKg`, ≤ available quantity — on the server. | Buyer | Invalid quantities are rejected with a clear message. |
| FR-031 | The system shall calculate order totals (quantity × price/kg + delivery charge) on the server; client-submitted prices are never trusted. | System | Tampered client totals have no effect on the stored amount. |
| FR-032 | The system shall create orders initially as `pending` / `unpaid` and process payment through SSLCommerz sandbox with server-side validation. | Buyer | Payment page opens; callback is validated server-side. |
| FR-033 | The system shall mark the order `confirmed` / `paid` only after successful payment validation, and only then deduct batch stock. | System | Stock decreases exactly once per successful payment. |
| FR-034 | The system shall mark the order `failed` when payment fails or is cancelled, without deducting stock. | System | Failed payment leaves available quantity unchanged. |
| FR-035 | The system shall allow buyers to retry payment for a `pending`/`unpaid` order until the batch's harvest date; no separate expiry applies. | Buyer | Retry opens payment again; blocked after harvest date. |
| FR-036 | The system shall handle payment callbacks idempotently — duplicate callbacks must not duplicate payment records or stock deductions. | System | Replaying a callback changes nothing the second time. |
| FR-037 | The system shall not allow buyers to directly cancel a confirmed, paid order or trigger refunds through the platform. | Buyer | No cancel/refund action exists for the buyer. |

### 4.8 Order & Batch Status Management

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-038 | The system shall implement order status flow: `pending → confirmed → dispatched → delivered`, plus `pending → failed` and `confirmed → cancelled`. | System | Only allowed transitions succeed. |
| FR-039 | The system shall track payment status separately as `unpaid`, `paid`, `refund_pending`. | System | Status changes follow payment/batch events as defined. |
| FR-040 | When an Operator dispatches or delivers a batch, the system shall move that batch's confirmed orders to the corresponding status. | Operator | All affected orders update consistently. |
| FR-041 | When an Operator cancels a batch, the system shall set its confirmed paid orders to `cancelled` with payment status `refund_pending`. | Operator | All affected orders update; no other batch's orders are touched. |
| FR-042 | The system shall display Sold Out as a display condition only, not as a batch status. | System | Status enum contains only `open`, `dispatched`, `delivered`, `cancelled`. |

### 4.9 Order Listings

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-043 | The system shall let buyers view only their own orders, filterable by status, sorted newest first. | Buyer | Other buyers' orders are never visible. |
| FR-044 | The system shall let Operators view orders for their own batches, filterable by status, sorted newest first. | Operator | Only owner's batch orders are visible. |

### 4.10 Dashboards

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-045 | The system shall provide a Buyer dashboard showing: total orders, active orders (confirmed/dispatched), total kg purchased, total spent, next upcoming harvest, monthly spending chart, and spending by crop name. | Buyer | All statistics reflect the buyer's own data. |
| FR-046 | The system shall provide an Operator dashboard showing: total batches, open batches, total kg sold, total revenue (valid payments minus pending refunds), monthly revenue chart, revenue by crop name, and an admin-verification notice when the account is not verified. | Operator | Statistics cover only the operator's own batches; notice shown only when unverified. |
| FR-047 | The system shall provide an Admin dashboard showing: total users, total operators (including count awaiting verification), total batches, total revenue (all valid payments), revenue by crop name, and top farmer groups by revenue. | Admin | Platform-wide figures are accurate. |

### 4.11 AI Assistant

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-048 | The system shall provide a dedicated AI assistant page linked in the navbar, visible to everyone. | All | Guests can open the page. |
| FR-049 | The system shall allow only logged-in users (Buyer, Operator, Admin) to send messages; guests see a login prompt. | All | Guest message attempt is blocked. |
| FR-050 | The system shall process messages through the Google Gemini API with the API key held server-side, scoped to agricultural and platform-related questions. | System | Responses returned to the user; key never exposed to the client. |

### 4.12 Admin — Monitoring & Analytics

| ID | Requirement | Role | Acceptance Criteria |
|---|---|---|---|
| FR-051 | The system shall allow Admin to monitor all harvest batches and transactions platform-wide. | Admin | Complete lists displayed with key details. |

---

## 5. Non-Functional Requirements (NFR)

| ID | Requirement | Acceptance Criteria |
|---|---|---|
| NFR-001 | The system shall work properly across desktop, tablet, and mobile devices. | All core flows usable without layout breakage at common breakpoints. |
| NFR-002 | The system shall provide a smooth user experience with reasonable page loading and API response times under normal network conditions. | No visible freezing; pages render in reasonable time on normal connections. |
| NFR-003 | The backend shall follow a modular MVC architecture in Express + TypeScript. | Code organized by routes/controllers/services/models. |
| NFR-004 | Code shall be readable, maintainable, beginner-friendly, using TypeScript consistently without mixing JavaScript unnecessarily. | Consistent language and simple structure throughout. |
| NFR-005 | The system shall protect all private data: users can access only their own orders, payments, and resources. | Cross-user access attempts are rejected. |
| NFR-006 | The system shall handle loading, empty, error, and success UI states for data-driven views. | Each list/page shows appropriate states. |
| NFR-007 | The system shall use BDT (৳) exclusively for all amounts. | No other currency appears anywhere. |
| NFR-008 | The system shall avoid unnecessary packages, files, and abstractions. | Dependencies limited to assignment needs. |

---

## 6. Business Rules and Constraints

| ID | Rule |
|---|---|
| BR-001 | Only `open` batches accept new orders; no orders after the harvest date. |
| BR-002 | Order quantity: whole kg, positive, ≥ `minOrderKg`, ≤ available quantity. |
| BR-003 | Server calculates totals; client prices are never trusted. |
| BR-004 | Stock is deducted only after successful server-side payment validation; never on pending/failed payment. |
| BR-005 | Batch quantity cannot be reduced below quantity already sold. |
| BR-006 | Batch editable only while `open`; `delivered` and `cancelled` are final. |
| BR-007 | Batch delete allowed only with zero confirmed orders; otherwise cancel. |
| BR-008 | Batch cancellation sets confirmed paid orders → `cancelled` / `refund_pending`. Refund processing is out of scope. |
| BR-009 | Only verified Operators may create batches; `isVerified` is Admin-controlled. |
| BR-010 | One role per account; users cannot self-change roles. |
| BR-011 | Crop cannot be deleted while referenced by any batch; deactivation is the alternative. |
| BR-012 | Only the owning Operator can update their batch status. |
| BR-013 | All amounts in BDT; delivery charge is a flat per-batch fee included in the server-calculated total. |
| BR-014 | SSLCommerz Sandbox is the payment gateway; Stripe only as an instructor-approved fallback, never both, sandbox only. |
| BR-015 | No guest checkout; no notifications; no refund execution; no logistics features. |

---

## 7. External Integration Requirements

| ID | Integration | Requirements |
|---|---|---|
| EX-001 | **SSLCommerz (Sandbox)** | Initiate payment server-side; validate IPN/callback server-side; map success/failure/cancel to order/payment status; idempotent handling; amounts in BDT; store transaction records. |
| EX-002 | **Google Gemini API** | Called only from the server; API key stored in server environment; prompts scoped to agricultural/platform Q&A; accessible per FR-049/FR-050. |
| EX-003 | **BetterAuth + MongoDB Adapter** | Handles registration, login, sessions; passwords hashed; default session behavior. |

> Fallback rule: if SSLCommerz sandbox is unavailable and the instructor approves, replace with Stripe (sandbox only) — never implement both.

---

## 8. Data Validation Requirements

| ID | Field / Input | Rule |
|---|---|---|
| DV-001 | Email | Valid format; unique at registration. |
| DV-002 | Password | ≥ 8 chars, ≥ 1 uppercase, ≥ 1 lowercase (FR-002). |
| DV-003 | Order quantity | Positive whole number ≥ `minOrderKg` ≤ available quantity (server-side). |
| DV-004 | Price per kg, `minOrderKg`, delivery charge | Positive numbers in BDT; `minOrderKg` ≤ total quantity. |
| DV-005 | Harvest date | Required; must be a valid future date for new batches. |
| DV-006 | Batch quantity | Positive; ≥ quantity already sold when editing. |
| DV-007 | Crop selection | Must reference an existing, active crop from the master list. |
| DV-008 | Profile fields | Name, phone, district, address, farm/group name: non-empty strings with sensible length limits. |
| DV-009 | Status transitions | Only transitions defined in FR-038/FR-020 accepted; all others rejected. |
| DV-010 | Payment callback | Amount, currency, and transaction ID verified server-side before marking paid. |

---

## 9. Error Handling Requirements

| ID | Requirement | Acceptance Criteria |
|---|---|---|
| ER-001 | API errors shall return clear JSON responses with appropriate HTTP status codes and messages. | Consistent error body shape across endpoints. |
| ER-002 | The UI shall display user-friendly error messages when data loading or actions fail. | No raw stack traces or blank screens shown to users. |
| ER-003 | Payment failure shall mark the order `failed`, show an error message, and not deduct stock. | Available quantity unchanged after failure. |
| ER-004 | Duplicate payment callbacks shall be handled idempotently. | Second callback causes no duplicate payment or stock deduction. |
| ER-005 | Unauthorized/forbidden access shall return appropriate 401/403 responses. | Role violations are blocked and reported correctly. |
| ER-006 | Validation failures shall return field-level messages. | Users see which input is invalid. |

---

## 10. Acceptance Criteria

The SRS is considered fulfilled when:

1. **AC-01:** All FR requirements are implemented and pass their acceptance criteria.
2. **AC-02:** Buyer journey works end-to-end: register → login → browse/search/filter/sort → view batch → valid pre-order → SSLCommerz sandbox payment → confirmed order → track status.
3. **AC-03:** Operator journey works end-to-end: register → Admin verification → create batch → manage batch → view orders → update status (dispatch/deliver/cancel).
4. **AC-04:** Admin journey works end-to-end: login → crop CRUD → verify/reject operators → manage users → monitor batches/transactions → view analytics.
5. **AC-05:** All business rules (BR-001–BR-015) are enforced server-side.
6. **AC-06:** Payment and stock integrity holds: no double deduction, no stock loss on failure, no trusting client prices.
7. **AC-07:** RBAC blocks cross-role and cross-user access in UI and API.
8. **AC-08:** Dashboards (FR-045–FR-047) display correct statistics and charts.
9. **AC-09:** AI assistant page works per FR-048–FR-050.
10. **AC-10:** Application is responsive on desktop, tablet, and mobile.
11. **AC-11:** Loading, empty, error, and success states are present across data views.

---

## 11. Requirement Priority

### Must Have (assignment-required)

FR-001–FR-005, FR-010–FR-012, FR-013–FR-023, FR-024–FR-037, FR-038–FR-044, FR-045–FR-047, FR-051, NFR-001–NFR-007, ER-001–ER-006, DV-001–DV-010, EX-001, EX-003, BR-001–BR-015.

### Should Have

- FR-048–FR-050 (AI assistant — part of assignment; treat as Must Have if the assignment marks it).
- NFR-008 (minimal dependencies).

### Out of Scope (confirmed excluded)

- Notifications (email/SMS/in-app).
- Refund processing (only `refund_pending` status).
- Delivery logistics, courier integration, real-time tracking, delivery scheduling.
- Multi-language support.
- Advanced analytics beyond specified dashboard statistics.
- Rate limiting, Google OAuth, guest checkout, multi-admin management.
- Conversation history and AI rate limiting (to be decided later — not required now).
- Additional payment methods beyond SSLCommerz (Stripe only as approved fallback).
- Production infrastructure and complex optimizations.

---

*End of document — derived from `docs/01-project-overview.md` and approved requirement-gathering decisions.*
