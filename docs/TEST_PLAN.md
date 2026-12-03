# Test Plan — Black Arena

## 1. Automated Test Suite (`npm test` / Vitest)

1. **Pricing & Formatting (`tests/unit/pricing.test.ts`)**:
   - Integer pesewa arithmetic (`25000` -> `GH₵250`).
   - Variant price override vs `basePricePesewas`.
   - Configurable delivery fee calculation (default `0`).
2. **Stock & Variant Selection Rules (`tests/unit/catalog.test.ts`)**:
   - `stock === null` treated as unlimited; `stock === 0` marked `"Sold out"` and disabled.
   - Quantity stepper clamped to `[1, min(10, stock)]`.
   - Colour URL query `?colour=` resolution and fallback to default colour.
3. **Ghana Phone Validation & Normalisation (`tests/unit/phone.test.ts`)**:
   - Accepts `0XXXXXXXXX` and `+233XXXXXXXXX`, normalises to `+233XXXXXXXXX`, rejects invalid lengths/prefixes.
4. **Cart Persistence (`tests/unit/cart.test.ts`)**:
   - Same product with different colour or size stored as separate cart lines in `localStorage`.
5. **Checkout, Order Lookup & Webhook (`tests/integration/`)**:
   - Server ignores client-tampered prices/totals and uses server catalog.
   - Order lookup succeeds only when both `orderNumber` and normalised `phone` match.
   - Paystack webhook: valid `HMAC-SHA512` marks `PAID` & decrements finite stock; tampered signature returns `401`; duplicate webhook is idempotent.
   - Admin routes reject unauthenticated requests (`401`), enforce rate limits, and export valid CSV.

---

## 2. Manual Paystack Test Checklist (Card & MoMo)

- [ ] **Card (Test Mode)**: Complete checkout with Paystack test card -> verify redirect, webhook `PAID`, stock decrement, and confirmation page.
- [ ] **Ghana MoMo (Test Mode)**: Complete checkout with MTN MoMo / Telecel / AT test flow -> verify `PAID` status.
- [ ] **Tab-Close Recovery**: Close browser tab immediately after Paystack payment -> open `/order/<orderNumber>` with order number + phone number -> confirm `PAID` receipt appears.
- [ ] **Abandoned / Failed Payment**: Cancel on Paystack -> confirm order stays `PENDING`/`FAILED` and stock is unchanged.
