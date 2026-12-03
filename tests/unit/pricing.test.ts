import { describe, expect, it } from "vitest";
import {
  aggregateCartItems,
  calculateOrderTotals,
  formatGhs,
  getDeliveryFeePesewas,
  ghsToPesewas,
} from "@/lib/pricing";

describe("Pricing & Ghana Delivery Logic", () => {
  it("defaults delivery fee to 0 pesewas (GH₵0) until configured", () => {
    expect(getDeliveryFeePesewas("GREATER_ACCRA")).toBe(0);
    expect(getDeliveryFeePesewas("ASHANTI")).toBe(0);
    expect(getDeliveryFeePesewas("NORTHERN")).toBe(0);
    expect(getDeliveryFeePesewas("WESTERN")).toBe(0);
    expect(getDeliveryFeePesewas("VOLTA")).toBe(0);
    expect(() => getDeliveryFeePesewas("UNKNOWN_REGION")).toThrow();
  });

  it("recomputes item subtotals and grand total strictly from server variant prices", () => {
    const serverPrices = new Map<string, number>([
      ["var-tee", 25000], // GH₵250
      ["var-sweatshirt", 30000], // GH₵300
    ]);

    const accraTotals = calculateOrderTotals(
      [
        { variantId: "var-tee", quantity: 2 },
        { variantId: "var-sweatshirt", quantity: 1 },
      ],
      serverPrices,
      "GREATER_ACCRA"
    );

    expect(accraTotals.subtotalPesewas).toBe(80000); // 500 + 300 = GH₵800
    expect(accraTotals.deliveryFeePesewas).toBe(0);
    expect(accraTotals.totalPesewas).toBe(80000);

    const kumasiTotals = calculateOrderTotals(
      [{ variantId: "var-tee", quantity: 1 }],
      serverPrices,
      "ASHANTI",
      3500
    );
    expect(kumasiTotals.subtotalPesewas).toBe(25000);
    expect(kumasiTotals.deliveryFeePesewas).toBe(3500);
    expect(kumasiTotals.totalPesewas).toBe(28500);
  });

  it("aggregates duplicate variant lines and enforces per-item quantity bounds", () => {
    const merged = aggregateCartItems([
      { variantId: "v1", quantity: 2 },
      { variantId: "v1", quantity: 3 },
    ]);
    expect(merged).toEqual([{ variantId: "v1", quantity: 5 }]);

    expect(() =>
      aggregateCartItems([
        { variantId: "v1", quantity: 6 },
        { variantId: "v1", quantity: 5 }, // 11 > MAX_QTY_PER_ITEM (10)
      ])
    ).toThrow(/Maximum quantity/);

    expect(() => aggregateCartItems([{ variantId: "v1", quantity: 0 }])).toThrow();
    expect(() =>
      aggregateCartItems([{ variantId: "v1", quantity: 1.5 }])
    ).toThrow();
  });

  it("formats pesewas to GH₵ strings deterministically", () => {
    expect(formatGhs(25000)).toBe("GH₵250");
    expect(formatGhs(30000)).toBe("GH₵300");
    expect(formatGhs(117550)).toBe("GH₵1,175.50");
    expect(ghsToPesewas(250)).toBe(25000);
  });
});

