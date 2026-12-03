import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CategorySlug, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopFilterControls } from "@/components/product/ShopFilterControls";

export const metadata: Metadata = {
  title: "Shop Collection",
  description:
    "Browse BlackArena heavyweight graphic tees, hoodies, two-piece tracksuits, and accessories in Ghana Cedis (GHS).",
};

export const dynamic = "force-dynamic";

const VALID_CATEGORIES = new Set<string>(CATEGORIES.map((c) => c.slug));

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const category = typeof sp.category === "string" ? sp.category.trim() : "";
  const minPriceGhs =
    typeof sp.minPriceGhs === "string" ? Number(sp.minPriceGhs) : NaN;
  const maxPriceGhs =
    typeof sp.maxPriceGhs === "string" ? Number(sp.maxPriceGhs) : NaN;
  const newArrivals = sp.newArrivals === "true";
  const sort = typeof sp.sort === "string" ? sp.sort : "newest";

  const where: Prisma.ProductWhereInput = { isArchived: false };

  if (category && VALID_CATEGORIES.has(category)) {
    where.category = category as CategorySlug;
  }
  if (newArrivals) {
    where.isNewArrival = true;
  }
  if (Number.isFinite(minPriceGhs) && minPriceGhs > 0) {
    where.basePricePesewas = {
      ...(where.basePricePesewas as Prisma.IntFilter),
      gte: Math.round(minPriceGhs * 100),
    };
  }
  if (Number.isFinite(maxPriceGhs) && maxPriceGhs > 0) {
    where.basePricePesewas = {
      ...(where.basePricePesewas as Prisma.IntFilter),
      lte: Math.round(maxPriceGhs * 100),
    };
  }
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { description: { contains: q } },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price_asc"
      ? { basePricePesewas: "asc" }
      : sort === "price_desc"
        ? { basePricePesewas: "desc" }
        : { createdAt: "desc" };

  const productsRaw = await prisma.product.findMany({
    where,
    orderBy,
    include: {
      variants: {
        where: { isActive: true },
        select: { stock: true, design: true, colorHex: true },
      },
    },
  });

  const products = productsRaw.map((p) => {
    const hasUnlimited = p.variants.some((v) => v.stock === null);
    const totalStock = hasUnlimited
      ? null
      : p.variants.reduce((acc, v) => acc + (v.stock ?? 0), 0);
    const designMap = new Map<string, string | null>();
    for (const v of p.variants) {
      if (!designMap.has(v.design)) {
        designMap.set(v.design, v.colorHex);
      }
    }
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category,
      basePricePesewas: p.basePricePesewas,
      isNewArrival: p.isNewArrival,
      images: p.images,
      totalStock,
      availableDesigns: Array.from(designMap.entries()).map(
        ([design, colorHex]) => ({ design, colorHex })
      ),
    };
  });

  const activeCategoryObj = CATEGORIES.find((c) => c.slug === category);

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

      <Suspense
        fallback={
          <div className="h-24 bg-charcoal border border-borderline animate-pulse mb-8" />
        }
      >
        <ShopFilterControls />
      </Suspense>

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

