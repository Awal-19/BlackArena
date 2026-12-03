# Data Model Specification — Black Arena

## 1. Design Principles

1. **Integer Pesewas Everywhere**: All prices, overrides, delivery fees, and totals are stored as integers (`GH₵250` = `25000` pesewas).
2. **Zero Customer Account Table**: Guest checkout only; contact and delivery fields live on `Order`.
3. **Nullable Stock & Price Override**: `ProductVariant.stock = null` means unlimited stock until the owner enters a count; `stock = 0` means `"Sold out"`. `pricePesewas = null` inherits `Product.basePricePesewas`.
4. **Immutable Order Snapshots**: `OrderItem` stores a snapshot of `productName` and `imageUrl` at purchase time.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    Product ||--o{ ProductColour : "has colours"
    Product ||--o{ ProductVariant : "has variants"
    ProductColour ||--o{ ProductImage : "has images"
    ProductColour ||--o{ ProductVariant : "variant colour"
    Order ||--|{ OrderItem : "contains"
    Order ||--o{ Payment : "settled via"

    Product {
        string id PK
        string slug UK
        string name
        text description
        int basePricePesewas
        string sizesJson
        boolean active
        int sort
    }

    ProductColour {
        string id PK
        string productId FK
        string slug
        string name
        string swatchHex
        int sort
    }

    ProductImage {
        string id PK
        string colourId FK
        string view "front | back | detail"
        string url
        string alt
        int sort
    }

    ProductVariant {
        string id PK
        string productId FK
        string colourId FK
        string size
        int stock "nullable (null = unlimited)"
        int pricePesewas "nullable (override)"
        boolean active
    }

    Order {
        string id PK
        string orderNumber UK
        string status "PENDING | PAID | SHIPPED | DELIVERED | FAILED"
        string customerName
        string customerPhone
        string customerEmail "nullable"
        string region
        string city
        string address
        string notes "nullable"
        int subtotalPesewas
        int deliveryFeePesewas
        int totalPesewas
        datetime createdAt
    }

    OrderItem {
        string id PK
        string orderId FK
        string productId
        string colourName
        string size
        int quantity
        int unitPricePesewas
        string productNameSnapshot
        string imageUrlSnapshot
    }

    Payment {
        string id PK
        string orderId FK
        string provider "paystack"
        string reference UK
        string status
        json rawEvent "sanitized, no secrets"
        datetime createdAt
    }

    StoreSetting {
        string key PK
        string value
    }
```

## 3. Configurable Store Settings (`StoreSetting`)
- `delivery_fee_pesewas`: Default `"0"` (`GH₵0`).
- `brand_whatsapp`: Configurable WhatsApp support number.
- `brand_instagram`: Configurable Instagram URL.
- `owner_notify_email`: Optional owner alert email.
