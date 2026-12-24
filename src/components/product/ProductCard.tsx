import React from "react";
import Link from "next/link";
import Image from "next/image";
import { formatGhs } from "@/lib/pricing";
import { CATEGORIES } from "@/lib/constants";

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  category: string;
  basePricePesewas: number;
  isNewArrival?: boolean;
  images: unknown;
  totalStock: number | null;
  availableDesigns?: Array<{ design: string; colorHex: string | null }>;
}

export function ProductCard({
  product,
  priority = false,
}: {
  product: ProductCardData;
  priority?: boolean;
}) {
  const images = Array.isArray(product.images)
    ? (product.images as Array<{ url?: string; alt?: string }>)
    : [];
  const primaryImage = images[0]?.url || "";
  const primaryAlt = images[0]?.alt || product.name;
  const soldOut = product.totalStock !== null && product.totalStock <= 0;
  const categoryLabel =
    CATEGORIES.find((c) => c.slug === product.category)?.shortName ??
    product.category;

  return (
    <Link
      href={`/product/${product.slug}`}
      data-tilt-3d
      className="group flex flex-col bg-charcoal border border-borderline hover:border-gold/60 card-3d rounded-2xl overflow-hidden"
    >
      <div className="relative aspect-[4/5] w-full bg-graphite overflow-hidden p-3 sm:p-4">
        {primaryImage ? (
          <div className="relative w-full h-full">
            <Image
              src={primaryImage}
              alt={primaryAlt}
              fill
              priority={priority}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-contain object-center group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-ash">
            BLACKARENA
          </div>
        )}

        {/* Badges */}
        {(soldOut || product.isNewArrival) && (
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
            {soldOut ? (
              <span className="px-2 py-0.5 bg-obsidian/90 border border-borderline text-[10px] font-bold uppercase tracking-widest text-ash">
                Sold out
              </span>
            ) : (
              <span className="px-2 py-0.5 bg-obsidian/90 border border-crimson-light/70 text-[10px] font-bold uppercase tracking-widest text-crimson-light">
                New Drop
              </span>
            )}
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-ash">
            {categoryLabel}
          </p>
          <h3 className="text-sm sm:text-base font-medium text-alabaster group-hover:text-gold transition-colors line-clamp-1 mt-0.5">
            {product.name}
          </h3>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-alabaster">
            {formatGhs(product.basePricePesewas)}
          </span>

          {product.availableDesigns && product.availableDesigns.length > 1 ? (
            <span className="text-[11px] text-ash font-medium">
              {product.availableDesigns.length} colours
            </span>
          ) : product.category === "caps" &&
            product.availableDesigns?.[0]?.design ? (
            <span className="text-[11px] text-ash font-medium">
              {product.availableDesigns[0].design}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

