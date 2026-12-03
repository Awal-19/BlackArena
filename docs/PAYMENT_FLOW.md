# Payment Flow Specification — Black Arena (Paystack Ghana)

## 1. Security Invariants

1. **Zero Card/PIN Touch**: Card numbers, CVVs, and MoMo PINs are entered **only** on Paystack's hosted/inline UI—never sent to or logged by our server.
2. **Server-Authoritative Totals**: The server ignores client-sent prices/totals and computes `subtotalPesewas + deliveryFeePesewas` from `Product` / `ProductVariant` + `StoreSetting`.
3. **Currency**: Always `GHS` (sent to Paystack in integer pesewas).

---

## 2. End-to-End Sequence

```mermaid
sequenceDiagram
    participant U as Guest Browser
    participant S as Next.js Server
    participant DB as Database (Prisma)
    participant P as Paystack API

    U->>S: POST /api/checkout (items, customer details, method)
    S->>DB: Fetch Product, ProductVariant, StoreSetting
    S->>S: Validate Ghana phone + check finite stock
    S->>DB: Create Order (PENDING) + OrderItem snapshots
    S->>P: POST /transaction/initialize (amount in pesewas, currency: GHS, ref)
    P-->>S: authorization_url + reference
    S->>DB: Create Payment (PENDING)
    S-->>U: Redirect to authorization_url
    U->>P: Complete Card or MoMo (MTN / Telecel / AT)
    P->>S: POST /api/webhooks/paystack (charge.success + x-paystack-signature)
    S->>S: Verify HMAC-SHA512 signature (timingSafeEqual)
    S->>P: GET /transaction/verify/{reference}
    P-->>S: status=success, amount, currency=GHS
    S->>DB: Transaction: if PENDING -> PAID, decrement finite stock, log Payment
    S-->>U: Customer views /order/[orderNumber] (or looks up via order# + phone)
```

---

## 3. Edge-Case Handling

- **Duplicate / Replayed Webhooks**: Wrapped in a DB transaction checking `Order.status === "PENDING"` and `Payment.status !== "SUCCESS"`. Replays return `200 OK` without double-deducting stock.
- **Tampered Signature / Amount Mismatch**: Invalid `x-paystack-signature` returns `401`; amount/currency mismatch logs anomaly and does not mark `PAID`.
- **Tab Closed After Payment**: Webhook still completes `PENDING -> PAID`; customer retrieves confirmation via `/order/[orderNumber]` using **order number + phone number**.
- **Failed / Abandoned / Timed-out Payments**: Order stays `PENDING` or transitions to `FAILED` on `charge.failed`; stock is never deducted for unpaid orders.
