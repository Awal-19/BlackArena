"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatGhs } from "@/lib/pricing";

export default function CartPage() {
  const {
    items,
    hydrated,
    updateQuantity,
    removeItem,
    estimatedSubtotalPesewas,
    syncFromServerValidation,
  } = useCart();

  const [stockNotice, setStockNotice] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  // Validate localStorage cart against live server stock & prices on mount
  useEffect(() => {
    if (!hydrated || items.length === 0) return;

    let cancelled = false;
    setValidating(true);

    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.items) return;
        syncFromServerValidation(data.items);
        if (data.hasAdjustments) {
          setStockNotice(
            "One or more items in your bag were updated to reflect real-time stock availability."
          );
        }
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setValidating(false);
      });

    return () => {
      cancelled = true;
    };
    // Run once upon hydration
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const hasOutOfStockItem = items.some((i) => i.maxStock <= 0);

  if (!hydrated) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="h-64 bg-charcoal border border-borderline animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Guest Bag
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-alabaster mt-1">
          Shopping Bag
        </h1>
      </div>

      {stockNotice && (
        <div
          role="alert"
          className="mb-6 p-4 bg-amber-500/10 border border-amber-500/40 text-amber-300 text-sm flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{stockNotice}</span>
        </div>
      )}

      {items.length === 0 ? (
        <div className="py-16 px-6 bg-charcoal border border-borderline text-center">
          <ShoppingBag className="w-12 h-12 text-ash/50 mx-auto mb-4" />
          <h2 className="font-display text-xl font-semibold text-alabaster">
            Your shopping bag is empty
          </h2>
          <p className="text-sm text-ash mt-2 max-w-md mx-auto">
            Browse our Accra collection to add tees, hoodies, two-piece sets, or accessories.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center justify-center min-h-[48px] px-8 bg-gold text-alabaster font-bold text-xs uppercase tracking-wider hover:bg-gold-light transition-colors"
          >
            Shop Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => {
              const soldOut = item.maxStock <= 0;
              return (
                <div
                  key={item.variantId}
                  className={`flex gap-4 p-4 bg-charcoal border ${
                    soldOut ? "border-red-500/50" : "border-borderline"
                  }`}
                >
                  <Link
                    href={`/product/${item.slug}`}
                    className="relative w-24 h-28 sm:w-28 sm:h-32 shrink-0 bg-graphite overflow-hidden"
                  >
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.productName}
                        fill
                        sizes="112px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-ash">
                        BLACKARENA
                      </div>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          href={`/product/${item.slug}`}
                          className="font-medium text-base text-alabaster hover:text-gold"
                        >
                          {item.productName}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.variantId)}
                          aria-label={`Remove ${item.productName} from bag`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center text-ash hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-xs text-ash mt-1">
                        Size: <span className="text-alabaster font-medium">{item.size === "ONE_SIZE" ? "One size" : item.size}</span>{" "}
                        &bull; Design:{" "}
                        <span className="text-alabaster font-medium">{item.design}</span>
                      </p>
                      <p className="text-xs text-ash mt-1">
                        Unit Price: {formatGhs(item.unitPricePesewas)}
                      </p>

                      {soldOut && (
                        <p className="text-xs font-semibold text-red-400 mt-2">
                          Sold out — please remove this item to proceed to checkout.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <div className="inline-flex items-center border border-borderline bg-obsidian">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="w-10 h-10 flex items-center justify-center text-alabaster hover:text-gold"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-10 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.variantId, item.quantity + 1)
                          }
                          disabled={soldOut || item.quantity >= item.maxStock}
                          aria-label="Increase quantity"
                          className="w-10 h-10 flex items-center justify-center text-alabaster hover:text-gold disabled:opacity-30"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <span className="text-base font-bold text-alabaster">
                        {soldOut
                          ? "GHS 0.00"
                          : formatGhs(item.unitPricePesewas * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Panel */}
          <div className="lg:col-span-4">
            <div className="bg-charcoal border border-borderline p-6 sticky top-24 space-y-4">
              <h2 className="font-display text-lg font-bold uppercase tracking-wider border-b border-borderline pb-3">
                Order Summary
              </h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-ash">Items Subtotal</span>
                  <span className="font-semibold text-alabaster">
                    {formatGhs(estimatedSubtotalPesewas)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-ash">
                  <span>Delivery (Ghana)</span>
                  <span>GHS 35 Accra / GHS 60 Regions</span>
                </div>
              </div>

              <div className="border-t border-borderline pt-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-alabaster">
                  Estimated Subtotal
                </span>
                <span className="text-xl font-bold text-gold">
                  {formatGhs(estimatedSubtotalPesewas)}
                </span>
              </div>

              {hasOutOfStockItem ? (
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[50px] bg-graphite border border-borderline text-ash text-xs font-bold uppercase tracking-wider cursor-not-allowed"
                >
                  Remove Sold-Out Items to Continue
                </button>
              ) : (
                <Link
                  href="/checkout"
                  className="w-full min-h-[50px] bg-gold text-alabaster font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 hover:bg-gold-light transition-colors"
                >
                  {validating ? "Checking Stock..." : "Proceed to Guest Checkout"}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}

              <Link
                href="/shop"
                className="block text-center text-xs text-ash hover:text-alabaster pt-1"
              >
                &larr; Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

