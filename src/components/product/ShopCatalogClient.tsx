"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/constants";
import { filterProducts } from "@/data/products";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopFilterControls } from "@/components/product/ShopFilterControls";

const VALID_CATEGORIES = new Set<string>(CATEGORIES.map((c) => c.slug));

export function ShopCatalogClient() {
  const searchParams = useSearchParams();

  const q = searchParams.get("q")?.trim() ?? "";
  const category = searchParams.get("category")?.trim() ?? "";
  const minPriceRaw = searchParams.get("minPriceGhs");
  const maxPriceRaw = searchParams.get("maxPriceGhs");
  const minPriceGhs = minPriceRaw ? Number(minPriceRaw) : NaN;
  const maxPriceGhs = maxPriceRaw ? Number(maxPriceRaw) : NaN;
  const newArrivals = searchParams.get("newArrivals") === "true";
  const sort = searchParams.get("sort") ?? "newest";

  const activeCategory = VALID_CATEGORIES.has(category) ? category : "";
  const activeCategoryObj = CATEGORIES.find((c) => c.slug === activeCategory);

  const products = useMemo(
    () =>
      filterProducts({
        q,
        category: activeCategory,
        minPriceGhs,
        maxPriceGhs,
        newArrivals,
        sort,
      }),
    [q, activeCategory, minPriceGhs, maxPriceGhs, newArrivals, sort]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          BlackArena Catalog
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-alabaster mt-1">
          {activeCategoryObj ? activeCategoryObj.name : "All Collection Pieces"}
        </h1>
        {activeCategoryObj && (
          <p className="text-sm text-ash mt-2 max-w-2xl">
            {activeCategoryObj.description}
          </p>
        )}
      </div>

      <ShopFilterControls />

      {products.length === 0 ? (
        <div className="py-16 px-6 bg-charcoal border border-borderline text-center">
          <h2 className="font-display text-xl font-semibold text-alabaster">
            No pieces match your current filters
          </h2>
          <p className="text-sm text-ash mt-2 max-w-md mx-auto">
            Try clearing your search keyword or adjusting your category and GHS price range.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center justify-center min-h-[44px] px-6 border border-gold text-gold text-xs font-semibold uppercase tracking-wider hover:bg-gold hover:text-obsidian transition-colors"
          >
            Reset Filters
          </Link>
        </div>
      ) : (
        <>
          <p className="text-xs text-ash mb-4">
            Showing {products.length} {products.length === 1 ? "piece" : "pieces"}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index < 4}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
