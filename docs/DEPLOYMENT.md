# Deployment & Go-Live Guide — Black Arena

## 1. Environment Variables (`.env.example`)

- `NEXT_PUBLIC_APP_URL` — Canonical site URL (used for CORS, metadata, Paystack callbacks).
- `DATABASE_URL` (+ `DIRECT_URL` for pooled Postgres).
- `PAYSTACK_SECRET_KEY` / `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` (`sk_test_...` / `pk_test_...` in dev; `sk_live_...` / `pk_live_...` in prod).
- `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_JWT_SECRET`.
- `RESEND_API_KEY`, `EMAIL_FROM` (optional guest email receipts & owner alerts).
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (optional runtime image uploads).

---

## 2. Deployment Steps (Vercel / Railway / Docker)

1. Provision PostgreSQL (Neon, Supabase, or Railway) and set `DATABASE_URL`.
2. Run Prisma migrations & seed initial 7 products (`npm run build:prod`).
3. Configure all environment variables in hosting dashboard.
4. Attach custom domain with HTTPS.
5. Set Paystack Webhook URL to `https://<domain>/api/webhooks/paystack`.

---

## 3. Replace-Before-Launch & Go-Live Checklist

- [ ] **Replace placeholder photos** containing third-party neck labels:
  - `ringer-tee-white-green.jpg` (`"WEEKDAY"` neck label)
  - `normal-tee-astronaut-black.jpg` (`"A.U.D.C.K."` neck label)
- [ ] Confirm real sizes, stock counts, delivery fee, and WhatsApp/Instagram settings in `/admin`.
- [ ] Switch Paystack keys from `sk_test_` / `pk_test_` to `sk_live_` / `pk_live_`.
- [ ] Perform one real small-value (`GH₵1`–`GH₵5`) MoMo & Card smoke test before public drop announcement.
