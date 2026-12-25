"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatGhs } from "@/lib/pricing";
import { CATEGORIES, MAX_QTY_PER_ITEM, PRODUCT_SIZES } from "@/lib/constants";
import { WhatsAppIcon } from "@/components/layout/FloatingWhatsAppButton";
import { WhatsAppOrderCheckout } from "@/components/order/WhatsAppOrderCheckout";

export interface ProductVariantView {
  id: string;
  sku: string;
  size: string;
  design: string;
  colorHex: string | null;
  pricePesewas: number;
  stock: number | null;
  imageUrl: string | null;
}

export interface ProductImageView {
  url: string;
  publicId?: string;
  alt?: string;
  design?: string | null;
}

export interface ProductDetailView {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  basePricePesewas: number;
  images: ProductImageView[];
  variants: ProductVariantView[];
}

export function ProductDetailClient({
  product,
}: {
  product: ProductDetailView;
}) {
  const { addItem } = useCart();
  const searchParams = useSearchParams();

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedDesign, setSelectedDesign] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [showDirectCheckout, setShowDirectCheckout] = useState(false);

  // Extract distinct designs & sizes in logical order
  const designs = useMemo(() => {
    const map = new Map<
      string,
      { design: string; colorHex: string | null; totalStock: number | null }
    >();
    for (const v of product.variants) {
      const existing = map.get(v.design);
      if (existing) {
        if (existing.totalStock === null || v.stock === null) {
          existing.totalStock = null;
        } else {
          existing.totalStock += v.stock;
        }
      } else {
        map.set(v.design, {
          design: v.design,
          colorHex: v.colorHex,
          totalStock: v.stock,
        });
      }
    }
    return Array.from(map.values());
  }, [product.variants]);

  useEffect(() => {
    if (designs.length === 1) {
      setSelectedDesign(designs[0].design);
      return;
    }
    const colourParam = searchParams.get("colour");
    if (colourParam) {
      const slugify = (s: string) =>
        s
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      const matched = designs.find(
        (d) =>
          slugify(d.design) === colourParam.toLowerCase() ||
          d.design.toLowerCase() === colourParam.toLowerCase()
      );
      if (matched) {
        setSelectedDesign(matched.design);
      }
    }
  }, [designs, searchParams]);

  const sizes = useMemo(() => {
    const present = new Set(product.variants.map((v) => v.size));
    return PRODUCT_SIZES.filter((s) => present.has(s));
  }, [product.variants]);

  const isOneSizeOnly = sizes.length === 1 && sizes[0] === "ONE_SIZE";

  useEffect(() => {
    if (isOneSizeOnly) {
      setSelectedSize("ONE_SIZE");
    }
  }, [isOneSizeOnly]);

  // Currently matched variant ONLY when BOTH design AND size are selected
  const selectedVariant = useMemo(() => {
    if (!selectedDesign || !selectedSize) return null;
    return (
      product.variants.find(
        (v) => v.design === selectedDesign && v.size === selectedSize
      ) ?? null
    );
  }, [product.variants, selectedDesign, selectedSize]);

  const activePricePesewas =
    selectedVariant?.pricePesewas ?? product.basePricePesewas;

  const maxAllowedQty = selectedVariant
    ? selectedVariant.stock === null
      ? MAX_QTY_PER_ITEM
      : Math.min(selectedVariant.stock, MAX_QTY_PER_ITEM)
    : 1;

  const handleDesignSelect = (design: string) => {
    setSelectedDesign(design);
    setQuantity(1);
    setActiveImageIdx(0);
    if (typeof window !== "undefined") {
      const slug = design
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const url = new URL(window.location.href);
      url.searchParams.set("colour", slug);
      window.history.replaceState(null, "", url.toString());
    }
  };

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    setQuantity(1);
  };

  // Helper to check stock for a given size under the currently selected design (or across all designs if none picked yet)
  const getStockForSize = (size: string): number | null => {
    if (selectedDesign) {
      const v = product.variants.find(
        (item) => item.design === selectedDesign && item.size === size
      );
      return v ? v.stock : 0;
    }
    const matching = product.variants.filter((v) => v.size === size);
    if (matching.length === 0) return 0;
    if (matching.some((v) => v.stock === null)) return null;
    return matching.reduce((sum, v) => sum + (v.stock ?? 0), 0);
  };

  const allSoldOut = product.variants.every(
    (v) => v.stock !== null && v.stock <= 0
  );
  const canAddToCart = Boolean(
    selectedVariant &&
      (selectedVariant.stock === null || selectedVariant.stock > 0)
  );

  const handleOrderOnWhatsApp = () => {
    if (
      !selectedVariant ||
      (selectedVariant.stock !== null && selectedVariant.stock <= 0)
    )
      return;

    setShowDirectCheckout((prev) => !prev);
  };

  const handleAddToCart = () => {
    if (
      !selectedVariant ||
      (selectedVariant.stock !== null && selectedVariant.stock <= 0)
    )
      return;

    const matchedImg =
      selectedVariant.imageUrl ||
      product.images.find((i) => i.design === selectedVariant.design)?.url ||
      product.images[0]?.url ||
      "";

    addItem(
      {
        variantId: selectedVariant.id,
        productId: product.id,
        slug: product.slug,
        productName: product.name,
        size: selectedVariant.size,
        design: selectedVariant.design,
        colorHex: selectedVariant.colorHex,
        unitPricePesewas: selectedVariant.pricePesewas,
        maxStock:
          selectedVariant.stock === null ? 9999 : selectedVariant.stock,
        imageUrl: matchedImg,
      },
      quantity
    );

    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const categoryInfo = CATEGORIES.find((c) => c.slug === product.category);
  const displayedImages = useMemo(() => {
    if (!selectedDesign) return product.images;
    const filtered = product.images.filter(
      (img) => img.design?.toLowerCase() === selectedDesign.toLowerCase()
    );
    return filtered.length > 0 ? filtered : product.images;
  }, [product.images, selectedDesign]);
  const currentImage = displayedImages[activeImageIdx] ?? displayedImages[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs text-ash mb-6 flex items-center gap-2 overflow-x-auto whitespace-nowrap"
      >
        <Link href="/" className="hover:text-alabaster">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-alabaster">
          Shop
        </Link>
        {categoryInfo && (
          <>
            <span>/</span>
            <Link
              href={`/shop?category=${categoryInfo.slug}`}
              className="hover:text-alabaster"
            >
              {categoryInfo.shortName}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-alabaster truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Image Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative aspect-[4/5] w-full bg-charcoal border border-borderline overflow-hidden p-4 sm:p-6">
            {currentImage?.url ? (
              <div className="relative w-full h-full">
                <Image
                  src={currentImage.url}
                  alt={currentImage.alt || product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-contain object-center"
                />
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-ash">
                BLACKARENA
              </div>
            )}

            {allSoldOut && (
              <span className="absolute top-4 left-4 px-3 py-1 bg-obsidian/90 border border-borderline text-xs font-bold uppercase tracking-widest text-ash">
                Sold Out
              </span>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pt-1 pb-2 no-scrollbar">
              {product.images.map((img, idx) => {
                const isActive = currentImage?.url === img.url;
                return (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      if (img.design && img.design !== selectedDesign) {
                        handleDesignSelect(img.design);
                      } else {
                        const localIdx = displayedImages.findIndex(
                          (d) => d.url === img.url
                        );
                        setActiveImageIdx(localIdx >= 0 ? localIdx : 0);
                      }
                    }}
                    aria-label={
                      img.design
                        ? `View ${img.design} photo ${idx + 1}`
                        : `View product photo ${idx + 1}`
                    }
                    className={`relative w-24 h-28 shrink-0 bg-charcoal border rounded-xl overflow-hidden transition-all ${
                      isActive
                        ? "border-gold ring-2 ring-gold/60 opacity-100"
                        : "border-borderline opacity-75 hover:opacity-100 hover:border-white/40"
                    }`}
                  >
                    <Image
                      src={img.url}
                      alt={img.alt || `${product.name} thumbnail ${idx + 1}`}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product Info & Variant Selector */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="border-b border-borderline pb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              {categoryInfo?.name ?? product.category}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-alabaster mt-1">
              {product.name}
            </h1>

            <div className="mt-3 flex items-center gap-3">
              <span className="text-2xl font-bold text-alabaster">
                {formatGhs(activePricePesewas)}
              </span>

              {selectedVariant && (
                <span
                  aria-live="polite"
                  className={`text-xs font-semibold px-2.5 py-1 border ${
                    selectedVariant.stock !== null && selectedVariant.stock <= 0
                      ? "border-red-500/40 bg-red-500/10 text-red-400"
                      : selectedVariant.stock !== null && selectedVariant.stock <= 3
                        ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
                        : "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                  }`}
                >
                  {selectedVariant.stock !== null && selectedVariant.stock <= 0
                    ? "Sold out"
                    : selectedVariant.stock !== null && selectedVariant.stock <= 3
                      ? `Only ${selectedVariant.stock} left`
                      : "In Stock"}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-ash leading-relaxed py-5 border-b border-borderline whitespace-pre-line">
            {product.description}
          </p>

          {/* 1. Colour Selector (hidden for single-colour products; just state the colour) */}
          <div className="py-5 border-b border-borderline">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-alabaster">
                Colour:{" "}
                <span className="text-gold">
                  {selectedDesign ?? "Select one"}
                </span>
              </span>
            </div>

            {designs.length > 1 && (
              <div className="flex flex-wrap gap-2.5">
                {designs.map((d) => {
                  const isSelected = selectedDesign === d.design;
                  const designOut =
                    d.totalStock !== null && d.totalStock <= 0;
                  return (
                    <button
                      key={d.design}
                      type="button"
                      onClick={() => handleDesignSelect(d.design)}
                      className={`min-h-[44px] px-3.5 py-2 border text-xs font-medium inline-flex items-center gap-2.5 transition-colors ${
                        isSelected
                          ? "border-gold bg-graphite text-alabaster ring-1 ring-gold"
                          : "border-borderline bg-charcoal text-ash hover:text-alabaster"
                      } ${designOut ? "opacity-55" : ""}`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                        style={{ backgroundColor: d.colorHex || "#1E1E1E" }}
                      />
                      <span>
                        {d.design}
                        {designOut ? " (Sold out)" : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Size Selector (hidden for one-size-only items such as caps) */}
          {!isOneSizeOnly && (
          <div className="py-5 border-b border-borderline">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-alabaster">
                2. Size:{" "}
                <span className="text-gold">
                  {selectedSize ?? "Select one"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="text-xs text-ash hover:text-gold inline-flex items-center gap-1 underline"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {sizes.map((size) => {
                const stock = getStockForSize(size);
                const isSelected = selectedSize === size;
                const isOut = stock !== null && stock <= 0;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={isOut}
                    onClick={() => handleSizeSelect(size)}
                    className={`min-h-[46px] px-2 border text-xs font-semibold uppercase tracking-wider flex flex-col items-center justify-center transition-colors ${
                      isSelected
                        ? "border-gold bg-graphite text-gold ring-1 ring-gold"
                        : isOut
                          ? "border-borderline bg-obsidian text-ash/45 line-through"
                          : "border-borderline bg-charcoal text-alabaster hover:border-gold/60"
                    }`}
                  >
                    <span>{size === "ONE_SIZE" ? "ONE SIZE" : size}</span>
                    {selectedDesign && isOut && (
                      <span className="text-[9px] no-underline font-normal text-red-400/90">
                        Out
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {/* 3. Quantity & Add to Cart CTA */}
          <div className="py-6 space-y-4">
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-ash">
                Quantity
              </span>
              <div className="inline-flex items-center border border-borderline bg-charcoal">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={!canAddToCart || quantity <= 1}
                  aria-label="Decrease quantity"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-alabaster hover:text-gold disabled:opacity-30"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(maxAllowedQty, q + 1))
                  }
                  disabled={!canAddToCart || quantity >= maxAllowedQty}
                  aria-label="Increase quantity"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-alabaster hover:text-gold disabled:opacity-30"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOrderOnWhatsApp}
              disabled={!canAddToCart}
              className={`w-full min-h-[52px] px-6 text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors ${
                canAddToCart
                  ? "bg-[#25D366] text-white hover:bg-[#1EBE5D] cursor-pointer"
                  : "bg-graphite border border-borderline text-ash cursor-not-allowed"
              }`}
            >
              {!selectedDesign ? (
                "Choose a colour"
              ) : !selectedSize ? (
                "Choose a size"
              ) : !selectedVariant ||
                (selectedVariant.stock !== null && selectedVariant.stock <= 0) ? (
                "Sold out"
              ) : (
                <>
                  <WhatsAppIcon className="w-5 h-5" />
                  Order on WhatsApp &mdash; {formatGhs(activePricePesewas * quantity)}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!canAddToCart}
              className={`w-full min-h-[44px] px-6 text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 border transition-colors ${
                canAddToCart
                  ? "border-borderline bg-charcoal text-alabaster hover:border-gold cursor-pointer"
                  : "bg-obsidian border-borderline text-ash/50 cursor-not-allowed"
              }`}
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4 text-gold" /> Added to Order List
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  Add to Order List
                </>
              )}
            </button>

            {showDirectCheckout && selectedVariant && canAddToCart && (
              <div className="p-4 bg-charcoal border border-borderline space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-gold">
                    Complete WhatsApp Order
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowDirectCheckout(false)}
                    className="text-xs text-ash hover:text-alabaster"
                  >
                    Close
                  </button>
                </div>
                <WhatsAppOrderCheckout
                  compact
                  items={[
                    {
                      variantId: selectedVariant.id,
                      productName: product.name,
                      design: selectedVariant.design,
                      size: selectedVariant.size,
                      quantity,
                      unitPricePesewas: selectedVariant.pricePesewas,
                    },
                  ]}
                  buttonLabel={`Save & Order (${formatGhs(activePricePesewas * quantity)})`}
                />
              </div>
            )}

            <p className="text-xs text-ash text-center">
              You&apos;ll confirm delivery and payment with us on WhatsApp.
            </p>

            {(!selectedDesign || !selectedSize) && !allSoldOut && (
              <p className="text-xs text-gold text-center font-medium">
                {!selectedDesign
                  ? "Please select a colour above before ordering."
                  : "Please select a size above before ordering."}
              </p>
            )}
          </div>

          {/* Delivery & Order Reassurance */}
          <div className="bg-charcoal border border-borderline p-4 space-y-2.5 text-xs text-ash">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-gold shrink-0" />
              <span>
                Nationwide Ghana delivery &bull; Confirmed directly on WhatsApp
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
              <span>
                Direct ordering via WhatsApp &mdash; no account or online card entry required.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="BlackArena Size Guide"
        >
          <div
            className="fixed inset-0 bg-black/80"
            onClick={() => setSizeGuideOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-charcoal border border-borderline p-6">
            <div className="flex items-center justify-between pb-4 border-b border-borderline">
              <h2 className="font-display text-lg font-bold uppercase tracking-wider">
                BlackArena Fit &amp; Size Guide
              </h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="p-2 text-ash hover:text-alabaster"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-ash mt-3">
              Relaxed modern streetwear cut. Take your usual size for a boxy drape, or size down for a closer fit.
            </p>
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-borderline text-gold uppercase">
                    <th className="py-2 pr-3">Size</th>
                    <th className="py-2 px-3">Chest (cm)</th>
                    <th className="py-2 pl-3">Length (cm)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderline text-alabaster">
                  <tr><td className="py-2 pr-3 font-semibold">S</td><td className="py-2 px-3">108</td><td className="py-2 pl-3">70</td></tr>
                  <tr><td className="py-2 pr-3 font-semibold">M</td><td className="py-2 px-3">114</td><td className="py-2 pl-3">72</td></tr>
                  <tr><td className="py-2 pr-3 font-semibold">L</td><td className="py-2 px-3">120</td><td className="py-2 pl-3">75</td></tr>
                  <tr><td className="py-2 pr-3 font-semibold">XL</td><td className="py-2 px-3">126</td><td className="py-2 pl-3">77</td></tr>
                  <tr><td className="py-2 pr-3 font-semibold">XXL</td><td className="py-2 px-3">132</td><td className="py-2 pl-3">79</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

