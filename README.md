<div align="center">

<img src="web/public/logo.png" alt="KrishiHut Logo" width="84" />

# KrishiHut

**Farm-to-Home Harvest Pre-Order Platform for Bangladesh**

*Connecting verified farmer groups directly with buyers before the harvest — fair prices for farmers, fresher produce for homes.*

[![Live Demo](https://img.shields.io/badge/Live_App-krishihut.vercel.app-2E8B57?style=for-the-badge&logo=vercel&logoColor=white)](https://krishihut.vercel.app)
[![API Server](https://img.shields.io/badge/API-api--beta--green--89.vercel.app-14532D?style=for-the-badge&logo=vercel&logoColor=white)](https://api-beta-green-89.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![BetterAuth](https://img.shields.io/badge/BetterAuth-111827?style=flat-square)
![Gemini AI](https://img.shields.io/badge/Google_Gemini-4285F4?style=flat-square&logo=googlegemini&logoColor=white)

[Live URL](#-live-deployment--credentials) · [Features](#-key-features) · [Architecture](#-architecture--structure) · [Packages](#-npm-packages-used) · [Setup](#-local-development)

</div>

---

## 🌱 Project Purpose

In Bangladesh's traditional agricultural supply chain, farmers often face uncertain demand and lose margin to multiple intermediaries, while buyers pay higher prices without knowing where or when their produce was harvested.

**KrishiHut** solves this through **pre-harvest ordering**:

1. **Verified farmer groups (Operators)** publish upcoming harvest batches with crop type, district, expected harvest date, available weight (kg), price per kg, minimum order quantity, and a flat delivery charge.
2. **Buyers** browse, filter, and reserve whole kilograms *before* the harvest date and pay online in **BDT (৳)**.
3. **Admins** verify operators, curate the master crop catalog, monitor transactions and batches, and oversee platform analytics.

> **Note:** KrishiHut is an academic full-stack web development assignment. All payments run in **sandbox/demo mode**, and all amounts are in **BDT (৳)** only.

---

## 🌐 Live Deployment & Credentials

| Service | URL |
| --- | --- |
| **Frontend (Web)** | [https://krishihut.vercel.app](https://krishihut.vercel.app) |
| **Backend (REST API)** | [https://api-beta-green-89.vercel.app](https://api-beta-green-89.vercel.app) |
| **AI Assistant** | [https://krishihut.vercel.app/ai](https://krishihut.vercel.app/ai) |

### 🔐 Admin Credentials

> ⚠️ Replace the placeholders below with your seeded admin account before final submission (keep real passwords out of source code/commits if your repo is public).

| Field | Value |
| --- | --- |
| **Role** | `admin` |
| **Email** | `admin@example.com` *(replace with your seeded admin email)* |
| **Password** | `YourAdminPassword` *(replace with your seeded admin password)* |

*(Public registration only allows creating **Buyer** (`user`) or **Operator** (`operator`) accounts — Admin accounts are provisioned through a trusted method.)*

---

## ✨ Key Features

### 🛒 Buyer (`user`)
- Browse, search, filter (by crop & district), sort (harvest date / price), and paginate open harvest batches.
- View full batch details including operator info, verification badge, ratings/reviews, harvest date, min order kg, flat delivery charge, and **Sold Out** state (`availableKg === 0`).
- Place pre-orders in whole kilograms with live price estimation and strict **server-side validation & pricing**.
- Complete payments through the sandbox checkout page (mobile banking & card options) and view dedicated **Success**, **Fail**, and **Cancel** screens.
- Track order progress (`pending → confirmed → dispatched → delivered`), inspect payment history, submit reviews, and manage personal profile.

### 🌾 Operator / Farmer Group (`operator`)
- Register with farm/group name (`isVerified: false` initially; batch creation is locked until Admin approves).
- Create, edit (while `open`), dispatch, deliver, cancel, or delete (only with zero confirmed orders) harvest batches.
- Automatically cascade batch status updates to related orders (`confirmed → dispatched → delivered`, or `cancelled` + `refund_pending` on cancellation).
- Monitor personal orders, kg sold, and revenue in the Operator dashboard.

### 🛡️ Admin (`admin`)
- **Platform Overview:** live MongoDB aggregation metrics (users, operators, pending verifications, batches, total revenue) + 6-month order volume chart (`Recharts`).
- **Crop Management:** full CRUD for crops (referenced crops can be deactivated rather than deleted).
- **User & Operator Management:** view users, change roles, and approve/reject operator verification requests.
- **Batch & Transaction Monitoring:** platform-wide batch status view (All / Active / Sold Out / Inactive) and transaction records with total valid revenue.

### 🤖 AI Assistant & Security
- **Google Gemini AI Assistant** (`/ai`) powered server-side via `@google/genai` (API key stays strictly in Express `.env`).
- **Authentication & Authorization:** BetterAuth session cookies + MongoDB adapter, exchanged via `POST /auth/token` for short-lived **in-memory JWTs** (never stored in `localStorage`).
- **Layered RBAC:** `verifyToken → verifyUser / verifyOperator / verifyAdmin → ownership check` on the Express API.
- **Data Integrity:** atomic MongoDB stock deduction, transaction-wrapped payment updates, unique `tranId` idempotency guard, and server-side total calculation.

---

## 🏗️ Architecture & Structure

KrishiHut is a **two-tier TypeScript application**: a Next.js App Router frontend calling a modular Express REST API backed by MongoDB.

```mermaid
flowchart LR
    U["Browser (Buyer / Operator / Admin)"] --> W["web/ (Next.js 16 App Router)"]
    W -->|"BetterAuth Cookies + Bearer JWT"| A["api/ (Express 5 + TypeScript)"]
    A --> M[("MongoDB Atlas")]
    A --> G["Google Gemini API"]
    A --> S["SSLCommerz Sandbox / Checkout"]
```

```text
KrishiHut/
├── docs/                           # Project specs & design documents (01–09)
├── api/                            # Express.js 5 + TypeScript backend
│   └── src/
│       ├── app.ts                  # Express app, CORS, BetterAuth mount, DB cold-start guard
│       ├── server.ts               # Local server entry point (port 5000)
│       ├── config/                 # MongoDB client & env helpers
│       ├── lib/                    # JWT sign/verify utilities
│       ├── middleware/             # Auth / RBAC & centralized error handler
│       ├── routes/                 # /api/v1 router index
│       └── modules/                # auth, users, profile, crops, batches, orders,
│                                   # payment, reviews, analytics, availability, chat
└── web/                            # Next.js 16 App Router + TypeScript frontend
    ├── app/
    │   ├── (site)/                 # Home, About, AI, Batches, Pre-order, Auth, Payment pages
    │   └── dashboard/              # Role-protected dashboards (user / operator / admin)
    ├── components/                 # Reusable UI & ShadCn components
    ├── lib/                        # API clients, auth helpers, nav & district data
    └── public/                     # Static assets & logo
```

---

## 💳 Order & Payment Flow

KrishiHut uses a **sandbox checkout flow** inspired by SSLCommerz (mobile banking: `bKash`, `Nagad`, `Rocket`; cards: `VISA`, `MASTERCARD`), with server-side validation and atomic MongoDB updates.

```mermaid
flowchart TD
    A["Buyer submits Pre-Order form"] --> B["POST /api/v1/orders (saves pending / unpaid + tranId)"]
    B --> C["POST /api/v1/payments/init"]
    C --> D["/payment/checkout?orderId=... (SANDBOX)"]
    D -->|Pay| E["Order: confirmed / paid · Payment: VALID · batch.availableKg -= quantityKg"]
    D -->|Simulate failure| F["Order: failed / unpaid · Payment: FAILED · stock unchanged"]
    D -->|Cancel| G["Order: failed / unpaid · Payment: CANCELLED · stock unchanged"]
    E --> H["/payment/success (batch, kg, amount, tranId, My Orders)"]
    F --> I["/payment/fail (nothing charged, Back to batch)"]
    G --> J["/payment/cancel (nothing charged, Back to batch)"]
```

- **Sold Out** is derived (`availableKg <= 0`) while `status` remains `"open"`.
- **Payment records** are saved automatically in the `payments` collection with a unique `tranId` index to prevent duplicates.
- **SSLCommerz server callbacks** (`POST /api/v1/payments/success`, `/fail`, `/cancel`, `/ipn`) resolve dynamically to the deployed API URL in production (never `localhost`).

---

## 📡 API Endpoints Overview

| Area | Base Path | Notes |
| --- | --- | --- |
| **Auth (BetterAuth)** | `/api/auth/*` | Sign up, sign in, sign out, get session |
| **JWT Token** | `POST /auth/token` | Exchanges BetterAuth session cookie for a 1-hour JWT |
| **Batches** | `/api/v1/batches` | Public list/detail (search, crop, district, sort, pagination) + Operator CRUD/lifecycle |
| **Crops** | `/api/v1/crops` | Active crops list + Admin CRUD |
| **Orders** | `/api/v1/orders` | Buyer pre-order creation & own order history |
| **Payments** | `/api/v1/payments` | Init, sandbox completion, history, SSLCommerz callbacks & IPN |
| **Reviews** | `/api/v1/reviews` | Buyer ratings/reviews for completed orders |
| **Profile** | `/api/v1/profile` | View/update allowed profile fields |
| **Admin** | `/api/v1/admin/*` | `users`, `operators`, `analytics`, `transactions` |
| **AI Chat** | `/api/v1/chats` | Google Gemini agricultural & platform assistant |
| **Availability** | `/api/v1/availability` | Availability helper endpoint |

---

## 📦 npm Packages Used

### Backend (`api/package.json`)

| Package | Version | Purpose |
| --- | --- | --- |
| `express` | `^5.3.0` | REST API web framework |
| `mongodb` | `^7.10.1` | Official MongoDB Node.js driver |
| `better-auth` | `^1.7.31` | Authentication, password hashing & session management |
| `sslcommerz-lts` | `^1.2.0` | SSLCommerz sandbox gateway integration & validation |
| `@google/genai` | `^3.12.0` | Server-side Google Gemini AI SDK |
| `cors` | `^2.8.6` | Cross-origin resource sharing middleware |
| `dotenv` | `^17.4.2` | Environment variable loading |

**Dev Dependencies:** `typescript` (`^5.9.3`), `tsx` (`^4.20.6`), `@types/express` (`^5.0.6`), `@types/cors` (`^2.8.19`), `@types/node` (`^24.19.5`)

### Frontend (`web/package.json`)

| Package | Version | Purpose |
| --- | --- | --- |
| `next` | `16.5.1` | React framework (App Router) |
| `react` / `react-dom` | `19.3.1` | UI rendering library |
| `@base-ui/react` | `^1.10.0` | Accessible UI primitives |
| `shadcn` | `^4.24.1` | ShadCn UI component toolkit |
| `class-variance-authority` | `^0.7.1` | Variant-based component styling |
| `cn` | `^0.5.2` | Class name merging helper |
| `lucide-react` | `^1.94.0` | Crisp UI icon library |
| `react-icons` | `^5.7.0` | Additional icon sets |
| `framer-motion` | `^15.0.3` | Smooth animations & transitions |
| `recharts` | `^3.11.3` | Dashboard analytics charts |
| `swiper` | `^14.5.0` | Sliders / carousels (e.g., reviews slider) |
| `react-markdown` | `^10.1.0` | Markdown rendering for AI responses |
| `next-themes` | `^0.4.6` | Theme handling |
| `tw-animate-css` | `^1.5.0` | Tailwind animation utilities |

**Dev Dependencies:** `tailwindcss` (`^4`), `@tailwindcss/postcss` (`^4`), `typescript` (`^5`), `eslint` (`^10`), `eslint-config-next` (`16.5.1`), `prettier` (`^3.10.3`), `prettier-plugin-tailwindcss` (`^0.8.1`), `@types/node` (`^20`), `@types/react` (`^19`), `@types/react-dom` (`^19`)

---

## 💻 Local Development

### Prerequisites
- **Node.js** 20+ (24 recommended)
- **MongoDB Atlas** cluster (or local MongoDB supporting transactions for payment flows)
- **Google Gemini API key** (for the AI assistant)

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd KrishiHut
```

### 2. Configure & start the API (`api/`)
```bash
cd api
npm install
```

Create `api/.env` with these variables (never commit `.env`):
```env
PORT=5000
DB_USER=your_mongodb_user
DB_PASS=your_mongodb_password
CLIENT_HOST_URL=http://localhost:3000
SERVER_HOST_URL=http://localhost:5000
FRONTEND_ORIGIN=http://localhost:3000
BETTER_AUTH_URL=http://localhost:5000
BETTER_AUTH_SECRET=your_random_secret
JWT_SECRET=your_jwt_secret
SSLCOMMERZ_STORE_ID=your_sandbox_store_id
SSLCOMMERZ_STORE_PASS=your_sandbox_store_pass
SSLCOMMERZ_STORE_IS_LIVE=false
GEMINI_API_KEY=your_gemini_api_key
GEMINI_AI_MODEL=your_gemini_model
```

Start the API server:
```bash
npm run dev
```
Runs at `http://localhost:5000`.

### 3. Configure & start the Web app (`web/`)
```bash
cd ../web
npm install
```

Create `web/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Start the Next.js dev server:
```bash
npm run dev
```
Runs at `http://localhost:3000`.

### Useful Scripts

| App | Command | Description |
| --- | --- | --- |
| `api/` | `npm run dev` | Start dev server with `tsx watch` |
| `api/` | `npm run typecheck` | Run TypeScript checks (`tsc --noEmit`) |
| `api/` | `npm run build` | Compile TypeScript to `dist/` |
| `web/` | `npm run dev` | Start Next.js dev server |
| `web/` | `npm run typecheck` | Run TypeScript checks (`tsc --noEmit`) |
| `web/` | `npm run lint` | Run ESLint |
| `web/` | `npm run build` | Create production build |

---

## 🚀 Deployment Notes (Vercel)

- Deploy **`api/`** and **`web/`** as separate Vercel projects.
- **Cross-site cookies:** Because `krishihut.vercel.app` and `api-beta-green-89.vercel.app` are on different `vercel.app` origins, production BetterAuth cookies use `SameSite=None; Secure; HttpOnly; Partitioned`.
- **MongoDB Atlas:** Allow `0.0.0.0/0` in Network Access for Vercel serverless outbound IPs. The API awaits `connectToMongoDB()` before handling requests to avoid serverless cold-start freeze timeouts.
- **Vercel env vars:**
  - `api`: `DB_USER`, `DB_PASS`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `JWT_SECRET`, `SERVER_HOST_URL`, `CLIENT_HOST_URL`, `FRONTEND_ORIGIN`, `SSLCOMMERZ_*`, `GEMINI_*`
  - `web`: `NEXT_PUBLIC_API_URL=https://api-beta-green-89.vercel.app`

---

## 📋 Out of Scope

Per the academic assignment scope, the following are intentionally excluded:
- Real refund processing & automated payouts (`refund_pending` is tracked as a status only)
- Email / SMS / push notifications
- Live courier logistics & delivery scheduling
- Multi-currency or multi-language support

---

<div align="center">

Built with 💚 for Bangladesh's farmers and buyers — **KrishiHut**

</div>
