# UI & Design Specification — Black Arena

## 1. Visual Direction & Palette

- **Theme**: **Black** (`#05070A`), **Ice White** (`#F0F9FF`), **Red** (`#DC2626` / `#EF4444`) with Apple-style Liquid Glass surfaces (`backdrop-filter: blur(28px) saturate(180%)`), specular edge highlights, magnetic buttons, and subtle 3D card depth.
- **Currency Formatting**: Always `GH₵250` (no trailing `.00` for whole cedis; `GH₵250.50` when pesewas are non-zero).

---

## 2. Page Specifications

### Shop Grid (`/` & `/shop`)
- **2 columns on phones**, 3–4 columns on tablet/desktop.
- **One card per product** (never duplicated for multiple colours).
- Card displays: single cover image (WebP/AVIF + lazy loading), product name, price (`GH₵250`), and `"2 colours"` label when `colourCount > 1`. **No colour swatches on grid cards.**
- Search input (by name) and simple sort (`Featured`, `Newest`, `Price: Low to High`, `Price: High to Low`).

### Product Detail (`/product/<slug>`)
- Swipeable gallery (`front`, `back`, `detail`) for the selected colour.
- **Colour selector** with labelled swatches (hidden for 1-colour products; just state the colour). Selecting a colour updates gallery & stock immediately and syncs `?colour=<slug>` in the URL.
- **Size selector**: Default `S, M, L, XL` (editable per product); sold-out (`stock === 0`) sizes are disabled.
- **Quantity stepper**: `1` to `10` (capped at finite `stock`).
- **Add to cart**: Disabled until colour (if multi-colour) and size are chosen, with clear inline prompt (`"Choose a size"`).

### Cart Drawer & `/cart` + Guest Checkout
- Separate line per `(product, colour, size)` with photo, name, colour, size, qty stepper, remove, and line total.
- Configurable delivery fee (default `GH₵0` until confirmed).
- Mobile-first tap targets (`>= 44px`), accessible contrast, and minimal JS payload for slow 3G/4G networks.
