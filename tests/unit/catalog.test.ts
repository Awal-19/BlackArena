import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/constants";
import { filterProducts, getProductBySlug, PRODUCTS } from "@/data/products";

describe("Static BlackArena Catalog & Categories", () => {
  it("exposes Tees, Hoodies, and Caps categories", () => {
    const shortNames = CATEGORIES.map((c) => c.shortName);
    expect(shortNames).toEqual(["Tees", "Hoodies", "Caps"]);
  });

  it("includes Tracksuit under Hoodies at GH₵500 with S/M/L/XL sizes and one colour", () => {
    const tracksuit = getProductBySlug("tracksuit");
    expect(tracksuit).toBeDefined();
    expect(tracksuit?.category).toBe("hoodies");
    expect(tracksuit?.basePricePesewas).toBe(50000);
    expect(tracksuit?.variants.map((v) => v.size)).toEqual(["S", "M", "L", "XL"]);
    expect(new Set(tracksuit?.variants.map((v) => v.design)).size).toBe(1);

    const hoodies = filterProducts({ category: "hoodies" });
    expect(hoodies.some((p) => p.slug === "tracksuit")).toBe(true);
  });

  it("includes both Normal Caps under Caps at GH₵150 with ONE_SIZE", () => {
    const caps = filterProducts({ category: "caps" });
    expect(caps.map((c) => c.slug).sort()).toEqual([
      "normal-cap-cream-green",
      "normal-cap-green-yellow",
    ]);

    for (const slug of ["normal-cap-cream-green", "normal-cap-green-yellow"]) {
      const cap = getProductBySlug(slug);
      expect(cap?.basePricePesewas).toBe(15000);
      expect(cap?.variants).toHaveLength(1);
      expect(cap?.variants[0].size).toBe("ONE_SIZE");
    }
  });

  it("includes all 11 products in the main shop grid", () => {
    const all = filterProducts({});
    expect(all).toHaveLength(PRODUCTS.length);
    expect(all).toHaveLength(11);
  });
});
