# KrishiHut — Project Overview

## 1. Project Introduction

KrishiHut is a **Farm-to-Home Harvest Pre-Order Platform** that connects verified farmer groups directly with buyers across Bangladesh through harvest pre-ordering. Farmers publish upcoming harvest batches (crop, quantity, harvest date, location, and price), and buyers reserve their required quantity in kilograms before the harvest and pay online via SSLCommerz.

The core idea is **pre-ordering agricultural products before they are harvested**. This gives farmers advance demand visibility and payment confirmation, while buyers gain direct access to fresh produce from its source at transparent prices. Delivery scheduling is not the core concept; the platform focuses on harvest pre-ordering and order management.

> **Note:** KrishiHut is an academic full-stack development assignment. It is not an operating commercial platform.

## 2. Problem Statement

KrishiHut addresses challenges in Bangladesh's traditional agricultural supply chain.

**Problems farmers face:**

- **Dependence on middlemen:** Multiple intermediaries reduce farmer profits.
- **Uncertain demand:** Farmers often do not know how much produce buyers will need before harvesting.
- **Low selling prices:** Limited control over pricing forces farmers to sell at lower rates.
- **Limited market access:** Small farmer groups struggle to reach buyers directly.

**Problems buyers face:**

- **High prices:** Multiple intermediaries increase the final price of produce.
- **Uncertain freshness:** Buyers may not know the source or harvest time of their products.
- **Lack of transparency:** Source, expected harvest date, available quantity, and fair price are hard to verify.
- **Limited direct access:** No convenient way to purchase upcoming harvests directly from farmer groups.

**How KrishiHut solves these problems:**

KrishiHut connects verified farmer groups directly with buyers through harvest pre-ordering. Farmers publish upcoming harvest batches and understand buyer demand before harvesting. Buyers browse harvest details, compare prices, reserve quantities, and pay online — reducing unnecessary intermediaries and improving price transparency.

## 3. Project Vision

To build a transparent pre-order platform that gives farmers demand visibility before harvesting and gives buyers across Bangladesh direct access to fresh agricultural products from verified farmer groups at fair, transparent prices.

## 4. Business Goals

- Reduce dependence on unnecessary middlemen in the agricultural supply chain.
- Improve price transparency for both farmers and buyers.
- Help farmers make better harvest decisions through visible pre-order demand.
- Provide direct farmer-to-buyer access to upcoming harvests.

> These are intended goals and future potential, not achieved measurable impact.

## 5. Target Audience

| Audience | Description |
|---|---|
| **Buyers** | Anyone in Bangladesh who registers as a Buyer and places orders where delivery is available. Urban and semi-urban families are an important target audience, but they are not the only eligible buyers. |
| **Operators** | Small and medium farmer cooperatives, farmer groups, and agro-entrepreneurs who want to sell upcoming harvests directly to buyers. |
| **Initial market** | Bangladesh, connecting agricultural producers with buyers nationwide. |

## 6. Stakeholders and Responsibilities

KrishiHut has exactly **three user roles**:

### 6.1 User (Buyer)

- Browse, search, filter, and sort available harvest batches.
- View batch details, prices, harvest dates, available quantities, and delivery charges.
- Place pre-orders (in whole kilograms) for open batches and pay via SSLCommerz.
- View personal order and payment history and track order status.
- Use the AI-powered assistant.

### 6.2 Operator (Farmer Group)

- Register and submit an application for Admin verification.
- Create and manage harvest batches after verification.
- Set price per kg, minimum order quantity, and a flat delivery charge per batch.
- View buyers and orders associated with their own batches.
- Update batch status and cancel batches under platform rules.

### 6.3 Admin

- Manage the master crop list (Create, Read, Update, Delete).
- Review and verify operator applications.
- Manage platform users.
- Monitor all harvest batches and transactions.
- View platform analytics and overall activity.

## 7. User Roles and Permissions

### 7.1 Buyer

**Allowed to:**

- Browse and search available harvest batches.
- View batch details, prices, harvest dates, and available quantities.
- Place pre-orders only for open batches that have not passed their harvest date.
- Pay through SSLCommerz.
- View their own orders and payment history.
- Track their order status.
- Use the AI assistant.

**Not allowed to:**

- Create or manage harvest batches.
- Access other buyers' private orders or payment information.
- Modify batch prices or quantities.
- Access operator or admin functionalities.

**Cancellation and refunds:**

- Buyers cannot directly cancel a confirmed, paid order or request an automatic refund through the platform.
- If an operator cancels a batch, confirmed orders become `cancelled` with `refund_pending` payment status.
- Actual refund processing is out of scope.

### 7.2 Operator

**Allowed to:**

- Register and submit an application for verification.
- Create harvest batches after Admin verification.
- View and manage their own batches.
- Edit batch information while its status is `open`.
- View buyers and orders associated with their batches.
- Update batch status according to allowed transitions.
- Cancel an open batch when necessary.

**Not allowed to:**

- Create batches before verification.
- Manage another operator's batches or orders.
- Edit batches after they have been dispatched, delivered, or cancelled.
- Reduce total batch quantity below the quantity already sold.
- Delete a batch with confirmed orders.
- Manage crops or verify other operators.

### 7.3 Admin

**Allowed to:**

- Create, view, update, and delete crops.
- Verify or reject operator applications.
- Manage platform users.
- Monitor all harvest batches and transactions.
- View platform-wide analytics.

**Not allowed to:**

- Bypass defined business rules (e.g., stock or payment integrity rules).

> Authorization is enforced with JWT and role-based access control (RBAC). Guest checkout is not supported. Admin accounts are created through a trusted method, not public registration.

## 8. Project Scope

### 8.1 In Scope

- Authentication and role-based user management (Buyer, Operator, Admin).
- Operator verification workflow by Admin.
- Crop management (Admin CRUD; operators select crops when creating batches).
- Harvest batch management (create, edit while open, status updates, cancellation).
- Batch browsing with search, filtering, and sorting.
- Harvest pre-ordering with business-rule validation (minimum order quantity, whole kilograms, stock limits, harvest-date limits).
- SSLCommerz **sandbox** payment integration with server-side validation (Stripe only as an instructor-approved fallback if SSLCommerz is unavailable; never both).
- Order and payment tracking with status workflows.
- Role-based dashboards and Admin analytics.
- Google Gemini-powered AI assistant for Buyers and Operators.

### 8.2 Out of Scope

- Email, SMS, or in-app notification systems.
- Actual refund processing.
- Delivery and logistics management, courier integration, real-time tracking, delivery scheduling.
- Multi-language support.
- Advanced analytics beyond the required dashboard statistics.
- Additional payment methods beyond the approved gateway.
- Production-level infrastructure and complex optimizations.

### 8.3 Core Business Rules

**Order status flow:**

- `pending → confirmed → dispatched → delivered`
- `pending → failed` (payment fails or is cancelled)
- `confirmed → cancelled` (associated batch is cancelled)

**Payment status (tracked separately):** `unpaid`, `paid`, `refund_pending`

- An order starts as `pending` / `unpaid`.
- After successful SSLCommerz server-side validation: `confirmed` / `paid`.
- Failed or cancelled payment: order becomes `failed`.
- Batch cancellation: confirmed paid orders become `cancelled` / `refund_pending`.

**Batch status flow:**

- `open → dispatched → delivered`
- `open → cancelled`
- Only `open` batches accept new orders.
- No orders after the harvest date.
- Operators can edit batch information only while `open`.
- `delivered` and `cancelled` are final.
- When available quantity reaches zero, a **Sold Out** label is displayed (display condition, not a status).
- When an operator dispatches or delivers a batch, its confirmed orders follow the corresponding order status.

**Quantity and pricing rules:**

- Each batch has an operator-defined `minOrderKg`.
- Orders must be whole numbers of kilograms, ≥ `minOrderKg`, ≤ available quantity, and positive.
- The server calculates all order totals; client-submitted prices are never trusted.
- Stock is deducted only after successful server-side payment validation.
- Payment callbacks must not cause duplicate stock deductions.
- Each batch has a flat delivery charge set by the Operator, displayed to buyers before ordering and included in the server-calculated total.
- All amounts are in **BDT (৳)**; no multi-currency support.

## 9. Core Features Overview

| Feature Area | Description |
|---|---|
| **Authentication & User Management** | Registration/login, role-based access (Buyer/Operator/Admin), Admin verification of operators. |
| **Crop Management** | Admin CRUD of the master crop list; operators select crops for batches. |
| **Harvest Batch Management** | Verified operators create and manage batches (crop, district, harvest date, quantity, price/kg, min order kg, delivery charge, status). |
| **Batch Discovery** | Buyers browse, search, filter, and sort available batches. |
| **Pre-Ordering** | Buyers order by kilogram with server-side validation of quantity, stock, and batch availability. |
| **Payment Integration** | SSLCommerz sandbox, server-side validation, payment history, handling of successful/failed/cancelled payments. |
| **Order Management & Tracking** | Buyers track their own orders; operators view orders per batch; status and cancellation workflows. |
| **Dashboards & Analytics** | Buyer dashboard (orders/payments), operator dashboard (batches/orders), Admin dashboard (users, crops, batches, transactions, analytics). |
| **AI-Powered Assistant** | Google Gemini-powered assistant accessible to Buyers and Operators for agricultural and platform-related questions. Detailed functionality is covered in later documentation. |

## 10. Business Value

KrishiHut's concept is based on real agricultural supply-chain problems in Bangladesh. The benefits below are presented as project goals and potential outcomes, not as achieved impact.

**For Farmers / Operators:**

- **Reduced dependency on middlemen** — direct connection with buyers.
- **Demand visibility** — pre-orders reveal potential demand before harvesting.
- **Better price transparency** — operators set and display their own prices.
- **Wider market access** — reach buyers across Bangladesh without traditional distribution channels.

**For Buyers:**

- **Direct purchasing** — from verified farmer groups.
- **Price transparency** — prices, delivery charges, quantities, and harvest dates visible before ordering.
- **Harvest information** — source and expected harvest date are known.
- **Convenient pre-ordering** — reserve quantity and pay online.

**For the supply chain:**

- Fewer unnecessary intermediaries.
- Better producer-buyer communication.
- More visible agricultural demand before harvesting.
- A more transparent, direct purchasing process.

## 11. Success Criteria

### 11.1 Assignment-Based Criteria

- All required assignment features are implemented.
- Correct role-based access for all three roles; authentication and authorization work correctly.
- Operators are verified before creating harvest batches.
- Crop and harvest batch management work correctly.
- Buyers can browse, search, filter, and sort batches.
- Pre-orders follow all defined business rules.
- SSLCommerz sandbox payment works with server-side validation (or an instructor-approved alternative if unavailable).
- Order and batch status transitions work correctly.
- Dashboards display relevant statistics.
- The Gemini AI feature works as required.
- The application is responsive across desktop, tablet, and mobile.
- Required deployment, documentation, README, and GitHub commit requirements are completed.

### 11.2 End-to-End Functional Journeys

- **Operator:** Register → Admin verification → create batch → manage batch and view orders → update status.
- **Buyer:** Register/login → browse and search → view batch → place valid pre-order → pay online → view confirmed order and track status.
- **Admin:** Login → manage crops → verify/reject operators → monitor users, batches, transactions → view analytics.

### 11.3 Code Quality and Reliability

- Modular MVC architecture for the Express backend.
- Readable, maintainable, beginner-friendly code.
- Server-side input validation; protected private and role-specific routes.
- Safe payment callbacks; no duplicate stock deductions.
- Proper loading, empty, error, and success UI states.
- No unnecessary packages, files, or abstractions.

> KrishiHut is evaluated against assignment requirements and marking criteria, not commercial business performance.

## 12. Constraints and Assumptions

### 12.1 Technology Stack

| Area | Technology |
|---|---|
| Frontend | Next.js (App Router) + **TypeScript** |
| UI Library | ShadCn |
| Styling | Tailwind CSS |
| Animation | Motion (Framer Motion) |
| Backend | Node.js + Express.js + **TypeScript** (modular MVC) |
| Database | MongoDB with Mongoose |
| Authentication | BetterAuth with MongoDB adapter |
| Authorization | JWT with Role-Based Access Control |
| Payment | SSLCommerz Sandbox (Stripe only as an approved fallback — never both) |
| AI Integration | Google Gemini API |

Both frontend and backend use TypeScript. JavaScript and TypeScript are not mixed unnecessarily.

### 12.2 Constraints

- Academic assignment: follow the original requirements and marking criteria.
- Prioritize required functionality over optional improvements.
- Beginner-friendly, readable code; avoid unnecessary packages, abstractions, and infrastructure.
- No new functionality without assignment justification or explicit approval.
- BDT (৳) is the only supported currency.
- No guest checkout; buyers must be authenticated to place orders.
- Single trusted Admin account; multi-admin management is not required.
- Notifications, refund processing, logistics, and multi-language support are excluded.

### 12.3 Assumptions

- Initial target market is Bangladesh; buyers across Bangladesh can register and order where delivery is available.
- The platform connects verified farmer groups with registered buyers.
- Seed data is provided for demonstration and testing.
- SSLCommerz Sandbox is the primary payment gateway; Stripe may be used only if SSLCommerz is unavailable and the instructor approves the replacement.
- Real refund processing remains outside the platform (status is tracked as `refund_pending` only).
