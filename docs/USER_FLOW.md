# User Flows — Black Arena

## 1. Guest Shopper Purchase Flow

```mermaid
flowchart TD
    A[Land on Home / Shop] --> B[Browse 2-col Mobile Grid or Search / Sort]
    B --> C[Tap Product Card -> /product/slug]
    C --> D{Multi-colour?}
    D -- Yes --> E[Select Colour -> Updates Gallery & ?colour= URL]
    D -- No --> F[View Single Colour Label & Gallery]
    E --> G[Select Size — Sold-out Disabled]
    F --> G
    G --> H[Set Quantity 1..10 up to Stock]
    H --> I[Tap Add to Cart -> Saved in localStorage]
    I --> J[Open Cart Drawer or /cart]
    J --> K[Checkout -> Enter Name, +233/0X Phone, Address, Method]
    K --> L[Tap Pay GH₵X -> Server Validates Catalog & Stock]
    L --> M[Paystack Hosted / Inline Payment: Card or MoMo]
    M --> N{Webhook + Paystack Verify}
    N -- Paid --> O[Order Paid + Atomic Stock Decrement + Email/Owner Alert]
    O --> P[Confirmation Page / Lookup via Order# + Phone]
    N -- Failed / Abandoned --> Q[Order Remains Pending / Failed — Stock Untouched]
```

### Key UX Rules
- **No customer accounts**: Zero login or signup walls.
- **One card per product** on `/shop`: Multi-colour items show `"2 colours"` without swatches on the card.
- **Colour URL sync**: Selecting a colour on `/product/<slug>` updates `?colour=<slug>` immediately without page reload.
- **Missing selection guard**: If `"Add to cart"` is disabled or tapped without a size/colour, display `"Choose a size"` / `"Choose a colour"`.
- **Tab-close resilience**: Even if the customer closes their browser after paying on Paystack, the `charge.success` webhook marks the order `PAID` and the customer can retrieve `/order/<orderNumber>` using their **order number + phone number**.

---

## 2. Owner Admin Flow (`/admin`)

```mermaid
flowchart LR
    A[Visit /admin] --> B[Rate-Limited Login]
    B --> C[Overview: Paid Revenue, Ready to Ship, Low Stock]
    C --> D[Products: Add/Edit/Hide, Colours, Sizes, Upload & Reorder Images, Stock]
    C --> E[Orders: Filter by Status, Mark SHIPPED/DELIVERED, Export CSV]
```
