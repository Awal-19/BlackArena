# System Architecture — Black Arena

## 1. Proposed Stack & Justification

| Layer | Choice | Justification |
| :--- | :--- | :--- |
| **Framework** | **Next.js (App Router) + TypeScript** | Server Components minimize client JS for slow 3G/4G Ghanaian mobile networks; built-in image optimization, metadata/Open Graph, and `sitemap.ts` / `robots.ts`. |
| **Styling** | **Tailwind CSS** | Zero-runtime utility CSS with custom Black (`#05070A`), Ice White (`#F0F9FF`), Red (`#DC2626`) tokens and Liquid Glass surfaces. |
| **Database** | **Prisma ORM** (SQLite for local dev, PostgreSQL for production) | Type-safe queries, atomic `$transaction` stock updates, and seamless migration between local SQLite and Neon/Supabase/Railway Postgres. |
| **Payments** | **Paystack (Ghana)** | Native support for MTN MoMo, Telecel Cash, AT Money, and Visa/Mastercard in GHS; zero card/PIN data touches our server. |
| **Media** | **Sharp build-time pipeline + `/public/products/<slug>/`** (Cloudinary optional for runtime admin uploads) | Produces WebP/AVIF + JPEG fallbacks in `thumb` and `large` sizes with consistent aspect ratios. |
| **Hosting** | **Vercel / Railway / Docker** | Fast edge delivery, simple env var management, and zero-ops HTTPS. |

---

## 2. Security & Performance Architecture

- **Server-Authoritative Pricing**: Totals, delivery fees, and stock are computed exclusively from the database in integer pesewas.
- **Rate Limiting**: Sliding-window rate limits on `/api/checkout`, `/api/orders/lookup`, and `/api/admin/auth/login`.
- **Security Headers & CORS**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security`, CSP allowing Paystack domains, and CORS restricted to `NEXT_PUBLIC_APP_URL`.
- **Admin Isolation**: `/admin` is unlinked from all public pages, marked `robots: { index: false, follow: false }`, and protected by `HttpOnly`, `SameSite=Lax` signed JWT cookies + `bcryptjs` password verification.
- **No Secrets in Frontend**: Only `NEXT_PUBLIC_*` keys reach the browser; `PAYSTACK_SECRET_KEY`, `ADMIN_PASSWORD_HASH`, and `ADMIN_JWT_SECRET` remain server-only.
