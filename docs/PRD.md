# Product Requirements Document (PRD) — Black Arena Storefront

| Metadata | Details |
| :--- | :--- |
| **Brand Name** | **Black Arena** *(working name from designs — to be confirmed)* |
| **Aesthetic & Palette** | Black (`#05070A`), Ice White (`#F0F9FF`), Red (`#DC2626` / `#EF4444`) with Liquid Glass surfaces |
| **Market & Currency** | Ghana — Ghana Cedis (`GHS`, displayed as `GH₵250`; stored as integer pesewas) |
| **Checkout Mode** | 100% Guest Checkout (zero customer logins or signups) |
| **Admin Access** | Single-owner `/admin` portal (hidden from public navigation, `noindex`) |
| **Document Status** | **Phase 1 — Awaiting Owner Approval** |

---

## 1. Executive Summary

**Black Arena** is a Ghanaian streetwear brand targeting mobile-first shoppers on variable 3G/4G connections. The storefront prioritizes:
- **Fast, lightweight browsing** (small JS, WebP/AVIF + JPEG fallback, lazy loading, 2-column mobile grid).
- **Zero-friction guest checkout** via **Paystack** (Card + MTN MoMo, Telecel Cash, AT Money).
- **Server-authoritative pricing & inventory** with idempotent Paystack webhooks and atomic stock updates.
- **Owner self-service** via `/admin` to edit products, colours, sizes, prices, stock, images, and fulfill/export orders.

---

## 2. Seed Catalog (7 Products)

Source photos live in `/source-images` and are optimized into `/public/products/<product-slug>/<colour>-<view>.webp` (plus AVIF/JPEG fallback, thumbnail + large sizes):

| # | Product Name | Price | Colours & Source Files | Notes & Prep |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Normal Tee** | `GH₵250` (`25000` pesewas) | Black (`normal-tee-black.jpg`), White (`normal-tee-white.jpg`) | Side-by-side front/back cropped into `-front` & `-back`. Remove bottom-right sparkle watermark on black. |
| 2 | **Sweatshirt (long sleeve)** | `GH₵300` (`30000` pesewas) | Black (`sweatshirt-black.jpg`), White (`sweatshirt-white.jpg`) | Front photos only. |
| 3 | **Space Tee** | `GH₵250` (`25000` pesewas) | Black (`space-tee-black.jpg`), White (`space-tee-white.jpg`) | Remove mismatched backgrounds (`rembg`) and place on uniform soft light-grey; keep original if cutout quality is poor. |
| 4 | **Normal Tee – Astronaut** *(working name)* | `GH₵250` (`25000` pesewas) | Black only (`normal-tee-astronaut-black.jpg`) | Clean noisy background + top-left partial icon. **Replace before launch** (`A.U.D.C.K.` neck label). |
| 5 | **Ringer Tee** | `GH₵250` (`25000` pesewas) | White / Green trim (`ringer-tee-white-green.jpg`), Black / Red trim (`ringer-tee-black-red.jpg`) | **Replace before launch** (`WEEKDAY` neck label on white/green). |
| 6 | **Normal Tee – Angel** *(working name)* | `GH₵250` (`25000` pesewas) | Black only (`normal-tee-angel-black.jpg`) | Crop top/bottom black bars and excess empty space. |
| 7 | **Acidic Wash Tee** | `GH₵250` (`25000` pesewas) | Black (washed look) (`acidic-wash-tee-black.jpg`) | Front chest print only; schema supports adding `back` / `detail` images later. |

- **Default Sizes**: `S`, `M`, `L`, `XL` (stored per product and editable in seed/admin).
- **Stock**: Unlimited (`null`) until owner enters numbers; `0` displays `"Sold out"`.

---

## 3. Core Pages & Functional Requirements

1. **Shop Page (`/` or `/shop`)**:
   - **One card per product** (never duplicated per colour). Displays 1 cover image, name, price (`GH₵250`), and `"2 colours"` when multi-colour. No colour swatches on grid cards.
   - 2-column grid on mobile, search by name, simple sort.
2. **Product Page (`/product/<slug>`)**:
   - Swipeable image gallery (`front`, `back`, `detail`) for the active colour.
   - Labelled **Colour selector** synced to URL (`?colour=black`); hidden for single-colour products (just state the colour).
   - **Size selector** (sold-out sizes disabled).
   - **Quantity stepper** (`1` to `10`, capped at stock when finite).
   - `"Add to cart"` disabled until colour (if multi-colour) and size are chosen, with clear prompt (e.g. `"Choose a size"`).
   - Price, description, and size guide placeholder.
3. **Cart (Slide-over Drawer + `/cart`)**:
   - Persisted in `localStorage`. Separate line per `(product, colour, size)`.
   - Shows photo, name, colour, size, quantity controls, remove, line total, subtotal, configurable delivery fee (default `GH₵0`), and total.
4. **Guest Checkout & Confirmation**:
   - Fields: full name, Ghana phone (`0XXXXXXXXX` or `+233XXXXXXXXX`, normalised), optional email, region/city, address/landmark, delivery notes, payment method (Card or MoMo: MTN, Telecel, AT).
   - Confirmation page shows order number, summary, delivery details, `"what happens next"`, sends optional email receipt + owner notification, and is reachable later by **order number + phone number**.
5. **Other & Admin**:
   - About, Contact (configurable WhatsApp/Instagram), Footer, 404.
   - `/admin` (unlinked, `noindex`): add/edit/hide products, colours, sizes, prices, images (upload & reorder), stock; filter orders by status; mark shipped/delivered; **export orders to CSV**.

---

## 4. Open Items (Require Owner Confirmation Before Phase 2)

1. Confirm brand name (**Black Arena**).
2. Confirm real sizes (currently `S, M, L, XL`).
3. Confirm initial stock numbers (currently unlimited/`null`).
4. Confirm delivery fee & delivery areas (currently `GH₵0`).
5. Confirm owner notification method (email and/or WhatsApp).
6. Provide WhatsApp number & Instagram link.
7. Confirm whether you already have a Paystack account and custom domain.
8. Confirm final names for **Item 4** (*Normal Tee – Astronaut*) and **Item 6** (*Normal Tee – Angel*).
9. Provide/confirm location of the `/source-images` folder (not yet present in workspace).
