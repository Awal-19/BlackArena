# API Specification — Black Arena

All responses use JSON and generic error messages in production (`{ error: { code, message } }`). No secrets are ever returned to the client.

---

## 1. Public Storefront Endpoints

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/products` | List active products (`q` search, `sort`: `featured \| price_asc \| price_desc \| newest`). Returns 1 item per product with cover image, `colourCount`, and `basePricePesewas`. |
| `GET` | `/api/products/[slug]` | Full product detail: `colours[]` (each with `images[]` ordered by `sort`), `sizes[]`, and `variants[]` (`stock`, `pricePesewas`). |
| `POST` | `/api/cart/validate` | Re-validates `localStorage` cart lines against current DB prices, active flags, and stock. |
| `POST` | `/api/checkout` | Rate-limited. Validates Ghana phone (`0XXXXXXXXX` / `+233XXXXXXXXX`), builds order from server-side catalog & `StoreSetting.delivery_fee_pesewas`, checks stock, creates `Order` (`PENDING`) + `OrderItem` snapshots, initializes Paystack transaction, returns `authorizationUrl` & `reference`. |
| `GET` | `/api/orders/lookup` | Rate-limited. Requires `orderNumber` + `phone` (normalised). Returns order status, summary, and delivery details so customers can reach confirmation even if they closed the tab after paying. |
| `POST` | `/api/webhooks/paystack` | Verifies `x-paystack-signature` (`HMAC-SHA512`), verifies transaction with Paystack API, atomically marks order `PAID` & decrements finite stock (`stock != null`), idempotent on duplicate events. |

---

## 2. Admin Endpoints (Authenticated `HttpOnly` JWT Cookie)

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/admin/auth/login` | Rate-limited owner login (`ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH` via `bcryptjs`). |
| `POST` | `/api/admin/auth/logout` | Clears admin session cookie. |
| `GET / POST` | `/api/admin/products` | List all products (including hidden) or create a product with colours, sizes, variants, and images. |
| `PATCH / DELETE` | `/api/admin/products/[id]` | Edit product, toggle `active` (hide/show), update colours/sizes/prices/stock, reorder images. |
| `POST` | `/api/admin/upload` | Upload & optimize product image (`front \| back \| detail`). |
| `GET` | `/api/admin/orders` | List orders with `status` filter (`PENDING \| PAID \| SHIPPED \| DELIVERED \| FAILED`). |
| `PATCH` | `/api/admin/orders/[id]` | Update order status (`SHIPPED`, `DELIVERED`). |
| `GET` | `/api/admin/orders/export` | Export filtered orders as RFC-4180 **CSV** (`Content-Type: text/csv`). |
| `GET / PATCH` | `/api/admin/settings` | Read/update `delivery_fee_pesewas`, `brand_whatsapp`, `brand_instagram`, `owner_notify_email`. |
