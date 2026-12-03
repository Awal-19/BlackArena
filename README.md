# BLACKARENA — Ghana Streetwear E-Commerce Storefront

A complete, mobile-first, low-bandwidth e-commerce platform built for **BlackArena** in **Ghana Cedis (`GHS`)**. Designed for instant guest conversion over mobile networks with **Paystack Card & Mobile Money (MTN MoMo, Telecel Cash, AT Money)** and a protected single-owner `/admin` portal.

---

## Key Features

- **100% Guest Checkout**: Zero customer logins, signups, wishlists, or accounts. Persistent `localStorage` shopping bag with live server stock/price synchronization.
- **Strict Variant & Stock Guards**: Size + Design/Colour must be selected before **Add to Cart** activates; live per-variant `"Out of Stock"` & low-stock indicators; atomic server-side stock deduction upon verified payment.
- **Server-Authoritative GHS Pricing**: All prices and regional delivery fees (**GHS 35.00** Greater Accra, **GHS 60.00** across the other 15 regions of Ghana) are stored and calculated in integer **pesewas** (`1 GHS = 100 pesewas`) on the server.
- **Paystack Ghana Integration**: Supports **MTN MoMo**, **Telecel Cash**, **AT Money**, and **Visa/Mastercard**; cryptographic `HMAC-SHA512` webhook verification + server-to-server transaction verification + strict idempotency locks. Zero raw card numbers, CVVs, or MoMo PINs ever touch our server.
- **Customer Notifications**: Automated Ghana SMS receipts (Arkesel SMS v2) + HTML email receipts (Resend, when optional guest email is supplied) + pre-filled WhatsApp support links.
- **Minimal Single-Owner `/admin`**: Protected by a signed `HttpOnly` JWT session cookie + rate-limited bcrypt login. Manage products, upload images (Cloudinary or local dev), edit variant SKUs/stock, and mark paid orders as `SHIPPED` or `DELIVERED`.

---

## Architecture & Documentation (`/docs`)

- [`docs/PRD.md`](docs/PRD.md) — Product requirements, personas, and explicit out-of-scope list
- [`docs/USER_FLOW.md`](docs/USER_FLOW.md) — Guest purchase & admin fulfillment journeys
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Tech stack justification & system design
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) — Entity-relationship model & Prisma schema
- [`docs/API_SPEC.md`](docs/API_SPEC.md) — Full REST & webhook endpoint specifications
- [`docs/PAYMENT_FLOW.md`](docs/PAYMENT_FLOW.md) — Card & MoMo sequence, webhook verification, and failure/timeout recovery
- [`docs/UI_SPEC.md`](docs/UI_SPEC.md) — Design tokens, accessibility, and mobile-first responsive rules
- [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) — Automated unit/integration tests + manual Paystack test checklist
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Vercel + Supabase/Neon + Paystack production deployment & go-live checklist

---

## Quickstart (Local Development)

### 1. Prerequisites
- **Node.js 20+** and **npm**

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Generate a password hash for your local `/admin` login:
```bash
node -e "console.log(require('bcryptjs').hashSync('BlackArenaAdmin2026!', 12))"
```
Set `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and a 64-character `ADMIN_JWT_SECRET` in `.env`.

> **Tip — Testing Payments Locally:**
> - **With Paystack Test Keys**: Paste your `sk_test_...` and `pk_test_...` keys from the [Paystack Dashboard](https://dashboard.paystack.com) to use Paystack's official Hosted Test Checkout for Card & Ghana Mobile Money.
> - **Offline / Instant Local Sandbox**: Set `PAYSTACK_SECRET_KEY="sk_test_local_simulator"` in `.env` (non-production only) to enable the built-in `/checkout/sandbox` simulator, which dispatches real `HMAC-SHA512` signed webhooks to `/api/webhooks/paystack`.

### 4. Initialize Database & Seed 10 Sample Products
```bash
npm run db:setup
```
*(Creates the local SQLite database via `prisma/schema.prisma` and seeds 10 BlackArena pieces across Tees, Hoodies, Two-Piece Sets, and Accessories.)*

### 5. Start the Development Server
```bash
npm run dev
```
- **Storefront**: `http://localhost:3000`
- **Owner Admin**: `http://localhost:3000/admin`

---

## Running Automated Tests

```bash
npm test
```
Runs the complete Vitest suite covering:
- **Unit Tests (`tests/unit/`)**: Pesewa pricing & regional delivery fee rules, Ghana `+233` phone validation & sanitization, stock validation, and Paystack `HMAC-SHA512` signature verification.
- **Integration Tests (`tests/integration/`)**: Guest checkout API (server price enforcement & stock checks), Paystack webhook verification & replay idempotency, and `/api/admin/*` authorization & rate-limiting guards.

---

## Production Deployment & Go-Live Summary

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for full step-by-step instructions:
1. Provision a managed PostgreSQL database (**Neon** or **Supabase** — `prisma/schema.postgresql.prisma`).
2. Deploy to **Vercel** using Build Command `npm run build:prod` and configure all production environment variables.
3. Attach your custom domain (e.g. `https://blackarena.gh`) with automatic HTTPS.
4. Set your Paystack Live Webhook URL to `https://blackarena.gh/api/webhooks/paystack`, switch to `sk_live_` / `pk_live_` keys, and complete a real small-value MoMo & Card smoke test before announcing your first drop.

