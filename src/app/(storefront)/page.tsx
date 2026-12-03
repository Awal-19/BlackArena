import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShieldCheck, Smartphone, Truck } from "lucide-react";
import { prisma } from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";
import { computeTotalStock } from "@/lib/stock";
import { ProductCard, type ProductCardData } from "@/components/product/ProductCard";

export const dynamic = "force-dynamic";

function mapProductToCard(p: {
  id: string;
  name: string;
  slug: string;
  category: string;
  basePricePesewas: number;
  isNewArrival: boolean;
  images: unknown;
  variants: Array<{ stock: number | null; design: string; colorHex: string | null }>;
}): ProductCardData {
  const totalStock = computeTotalStock(p.variants);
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
}

export default async function HomePage() {
  const [featuredRaw, newArrivalsRaw] = await Promise.all([
    prisma.product.findMany({
      where: { isArchived: false, isFeatured: true },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: {
        variants: {
          where: { isActive: true },
          select: { stock: true, design: true, colorHex: true },
        },
      },
    }),
    prisma.product.findMany({
      where: { isArchived: false, isNewArrival: true },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        variants: {
          where: { isActive: true },
          select: { stock: true, design: true, colorHex: true },
        },
      },
    }),
  ]);

  const featured = featuredRaw.map(mapProductToCard);
  const newArrivals = newArrivalsRaw.map(mapProductToCard);

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative min-h-[82vh] sm:min-h-[86vh] flex items-end md:items-center overflow-hidden border-b border-borderline">
        {/* Full-bleed responsive hero background */}
        <div aria-hidden="true" className="absolute inset-0 hero-bg-image" />
        {/* Directional dark overlays for crisp text contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden md:block bg-gradient-to-r from-obsidian/65 via-obsidian/25 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 md:hidden bg-gradient-to-t from-obsidian/70 via-obsidian/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-obsidian/80 to-transparent"
        />

        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-56 pb-10 sm:py-20 lg:py-24 relative z-10">
          <div className="max-w-2xl liquid-glass rounded-3xl p-6 sm:p-10 lg:p-12 space-y-6">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full liquid-glass-pill text-alabaster text-[11px] sm:text-xs font-semibold tracking-[0.22em] uppercase">
              <span className="w-2 h-2 rounded-full bg-gold shadow-[0_0_10px_#ef4444]" />
              Drop 01 // Engineered in Accra
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-alabaster leading-[1.04]">
              SILHOUETTES IN BLACK, ICE WHITE &amp; <span className="text-gold">RED</span>.
            </h1>

            <p className="text-base sm:text-lg text-alabaster max-w-xl leading-relaxed">
              Minimalist luxury Ghanaian streetwear built from heavyweight combed cotton and French terry. Instant guest checkout—no account required.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
              <Link
                href="/shop"
                className="min-h-[52px] px-8 rounded-full liquid-btn-primary text-alabaster font-bold text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2.5 transition-all duration-300"
              >
                Shop Collection
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/shop?newArrivals=true"
                className="min-h-[52px] px-8 rounded-full liquid-glass-pill text-alabaster font-semibold text-sm uppercase tracking-wider inline-flex items-center justify-center hover:bg-white/20 hover:border-white/45 transition-all duration-300"
              >
                View New Arrivals
              </Link>
            </div>

            <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-[11px] sm:text-xs uppercase tracking-[0.18em] text-alabaster">
              <span className="font-semibold text-gold">Accra Studio Edition</span>
              <span>300–450 GSM &bull; GHS Pricing</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Pieces */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Curated Flagships
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-alabaster mt-1">
              Featured Pieces
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-alabaster hover:text-gold inline-flex items-center gap-1.5"
          >
            All Pieces <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="p-10 bg-charcoal border border-borderline text-center text-ash text-sm">
            New featured pieces are arriving shortly.{" "}
            <Link href="/shop" className="text-gold underline">
              Browse the shop
            </Link>
            .
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {featured.map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={idx < 2}
              />
            ))}
          </div>
        )}
      </section>

      {/* Shop by Category */}
      <section className="bg-charcoal border-y border-borderline py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Explore Silhouettes
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-alabaster mt-1">
              Shop by Category
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/shop?category=${cat.slug}`}
                data-tilt-3d
                className="group relative aspect-[4/5] sm:aspect-[3/4] overflow-hidden border border-borderline bg-graphite flex flex-col justify-end p-5 hover:border-gold card-3d rounded-2xl"
              >
                <Image
                  src={cat.heroImage}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500 opacity-95"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-obsidian/25 to-transparent" />
                <div className="relative z-10">
                  <h3 className="font-display text-lg font-bold text-alabaster group-hover:text-gold transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-ash mt-1 line-clamp-2">
                    {cat.description}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-gold">
                    Explore <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Latest Release
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-alabaster mt-1">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/shop?sort=newest"
            className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-alabaster hover:text-gold inline-flex items-center gap-1.5"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {newArrivals.length === 0 ? (
          <div className="p-10 bg-charcoal border border-borderline text-center text-ash text-sm">
            No new arrivals available right now.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Trust & Ghana Delivery Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-charcoal border border-borderline p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <Smartphone className="w-6 h-6 text-gold shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-alabaster uppercase tracking-wider">
                MoMo &amp; Card Ready
              </h3>
              <p className="text-xs text-ash mt-1 leading-relaxed">
                Pay seamlessly in GHS with MTN MoMo, Telecel Cash, AT Money, or Visa/Mastercard via Paystack.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <Truck className="w-6 h-6 text-gold shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-alabaster uppercase tracking-wider">
                Accra &amp; Nationwide Dispatch
              </h3>
              <p className="text-xs text-ash mt-1 leading-relaxed">
                Flat GHS 35 across Greater Accra (24–48 hrs) and GHS 60 across all other 15 regions of Ghana.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <ShieldCheck className="w-6 h-6 text-gold shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-alabaster uppercase tracking-wider">
                100% Guest Checkout
              </h3>
              <p className="text-xs text-ash mt-1 leading-relaxed">
                Zero passwords or sign-ups. Instant SMS &amp; email order confirmation with live WhatsApp support.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
