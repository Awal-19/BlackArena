import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  isValidGhanaPhone,
  maskGhanaPhone,
  normalizeGhanaPhone,
  synthesizePaystackEmail,
} from "@/lib/phone";
import { sanitizeText } from "@/lib/sanitize";
import { validateStockAvailability, type VariantStockRecord } from "@/lib/stock";
import { getPaystackChannels, verifyPaystackSignature } from "@/lib/paystack";
import { evaluateDiscountRecord } from "@/lib/discount";
import { checkoutRequestSchema } from "@/lib/validations";

describe("Ghana Phone, Input Sanitization, Stock & Paystack HMAC", () => {
  it("validates and normalizes Ghana mobile numbers across MTN, Telecel, and AT prefixes", () => {
    expect(isValidGhanaPhone("024 412 3456")).toBe(true);
    expect(isValidGhanaPhone("055-123-4567")).toBe(true);
    expect(isValidGhanaPhone("+233201234567")).toBe(true);
    expect(isValidGhanaPhone("233271234567")).toBe(true);

    expect(normalizeGhanaPhone("024 412 3456")).toBe("+233244123456");
    expect(normalizeGhanaPhone("+233501234567")).toBe("+233501234567");
    expect(maskGhanaPhone("0244123456")).toBe("+23324***3456");

    // Reject invalid prefixes or lengths
    expect(isValidGhanaPhone("0111234567")).toBe(false);
    expect(isValidGhanaPhone("02412345")).toBe(false);
    expect(isValidGhanaPhone("abc")).toBe(false);
  });

  it("synthesizes a valid technical email for Paystack only when guest leaves email blank", () => {
    expect(synthesizePaystackEmail("0244123456", "")).toBe(
      "no-reply+233244123456@orders.blackarena.gh"
    );
    expect(synthesizePaystackEmail("0244123456", "Ama@Example.com ")).toBe(
      "ama@example.com"
    );
  });

  it("sanitizes XSS script blocks and HTML tags from guest inputs", () => {
    const dirty = `<script>alert('xss')</script><b>Kofi</b>   Mensah`;
    expect(sanitizeText(dirty)).toBe("Kofi Mensah");

    const parsed = checkoutRequestSchema.safeParse({
      items: [{ variantId: "var-1", quantity: 1 }],
      customer: {
        fullName: "<img src=x onerror=alert(1)>Ama Boateng",
        phone: "0244123456",
        email: "Ama@Example.com",
        deliveryRegion: "GREATER_ACCRA",
        deliveryCity: "East Legon",
        deliveryAddress: "<b>GA-184-2910</b>, Near Starbites",
        deliveryNotes: "<script>bad()</script>Call at gate",
      },
      payment: {
        method: "MOMO",
      },
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.customer.fullName).toBe("Ama Boateng");
      expect(parsed.data.customer.email).toBe("ama@example.com");
      expect(parsed.data.customer.marketingOptIn).toBe(false);
      expect(parsed.data.customer.deliveryNotes).toBe("Call at gate");
    }
  });

  it("prevents stock bypass via duplicate variant entries and flags out-of-stock variants", () => {
    const sampleVariants: VariantStockRecord[] = [
      {
        id: "v-limited",
        sku: "BA-LTD-M",
        size: "M",
        design: "Obsidian Black",
        pricePesewas: 28000,
        stock: 2,
        isActive: true,
        product: {
          id: "p1",
          name: "Arena Tee",
          slug: "arena-tee",
          isArchived: false,
        },
      },
      {
        id: "v-soldout",
        sku: "BA-OUT-L",
        size: "L",
        design: "Obsidian Black",
        pricePesewas: 28000,
        stock: 0,
        isActive: true,
        product: {
          id: "p1",
          name: "Arena Tee",
          slug: "arena-tee",
          isArchived: false,
        },
      },
    ];

    // Splitting qty 2 + qty 1 for the same variant when stock = 2 must fail!
    const splitAttempt = validateStockAvailability(
      [
        { variantId: "v-limited", quantity: 2 },
        { variantId: "v-limited", quantity: 1 },
      ],
      sampleVariants
    );
    expect(splitAttempt.valid).toBe(false);
    expect(splitAttempt.issues[0]?.reason).toBe("INSUFFICIENT_STOCK");

    const outAttempt = validateStockAvailability(
      [{ variantId: "v-soldout", quantity: 1 }],
      sampleVariants
    );
    expect(outAttempt.valid).toBe(false);
    expect(outAttempt.issues[0]?.reason).toBe("OUT_OF_STOCK");

    // Unlimited stock (stock = null) allows valid quantities up to MAX_QTY_PER_ITEM
    const unlimitedVariants: VariantStockRecord[] = [
      {
        id: "v-unlimited",
        sku: "BA-UNL-M",
        size: "M",
        design: "Black",
        pricePesewas: 25000,
        stock: null,
        isActive: true,
        product: {
          id: "p2",
          name: "Normal Tee",
          slug: "normal-tee",
          isArchived: false,
        },
      },
    ];
    const unlimitedAttempt = validateStockAvailability(
      [{ variantId: "v-unlimited", quantity: 5 }],
      unlimitedVariants
    );
    expect(unlimitedAttempt.valid).toBe(true);
  });

  it("restricts Paystack channels to card or mobile_money and validates discount codes", () => {
    expect(getPaystackChannels("CARD")).toEqual(["card"]);
    expect(getPaystackChannels("MOMO")).toEqual(["mobile_money"]);

    const now = new Date("2026-12-02T12:00:00Z");
    const validPct = evaluateDiscountRecord(
      {
        id: "d1",
        code: "DROP10",
        type: "PERCENTAGE",
        value: 10,
        startsAt: null,
        endsAt: new Date("2026-12-10T00:00:00Z"),
        usageLimit: 50,
        usedCount: 5,
        active: true,
      },
      25000,
      now
    );
    expect(validPct.valid).toBe(true);
    if (validPct.valid) expect(validPct.discountPesewas).toBe(2500);

    const expired = evaluateDiscountRecord(
      {
        id: "d2",
        code: "OLD",
        type: "FIXED",
        value: 5000,
        startsAt: null,
        endsAt: new Date("2026-12-01T00:00:00Z"),
        usageLimit: null,
        usedCount: 0,
        active: true,
      },
      25000,
      now
    );
    expect(expired.valid).toBe(false);
    if (!expired.valid) expect(expired.reason).toBe("EXPIRED");

    const usedUp = evaluateDiscountRecord(
      {
        id: "d3",
        code: "MAXED",
        type: "FIXED",
        value: 5000,
        startsAt: null,
        endsAt: null,
        usageLimit: 10,
        usedCount: 10,
        active: true,
      },
      25000,
      now
    );
    expect(usedUp.valid).toBe(false);
    if (!usedUp.valid) expect(usedUp.reason).toBe("LIMIT_REACHED");
  });

  it("verifies HMAC-SHA512 Paystack webhook signatures with timing-safe comparison", () => {
    const secret = "sk_test_unit_secret_key_12345";
    const body = JSON.stringify({
      event: "charge.success",
      data: { reference: "pay_ba_123", amount: 59500 },
    });
    const validSig = crypto
      .createHmac("sha512", secret)
      .update(body, "utf8")
      .digest("hex");

    expect(verifyPaystackSignature(body, validSig, secret)).toBe(true);
    expect(verifyPaystackSignature(body, "deadbeef", secret)).toBe(false);
    expect(verifyPaystackSignature(body + " ", validSig, secret)).toBe(false);
    expect(verifyPaystackSignature(body, null, secret)).toBe(false);
  });
});
