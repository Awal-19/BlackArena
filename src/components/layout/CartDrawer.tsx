"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatGhs } from "@/lib/pricing";
import { WhatsAppOrderCheckout } from "@/components/order/WhatsAppOrderCheckout";
import { WhatsAppIcon } from "@/components/layout/FloatingWhatsAppButton";

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
    estimatedSubtotalPesewas,
  } = useCart();
  const [showCheckoutForm, setShowCheckoutForm] = useState(false);
  const [placedOrderNumber, setPlacedOrderNumber] = useState<string | null>(null);

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={closeDrawer}
      />

      <div className="relative z-10 w-full max-w-md bg-charcoal border-l border-borderline h-full flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-borderline flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-gold" />
            <h2 className="font-display text-lg font-semibold tracking-wide uppercase">
              Your Bag ({items.reduce((acc, i) => acc + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close shopping bag"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-ash hover:text-alabaster"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-12 h-12 text-ash/50 mb-4" />
              <p className="text-base font-medium text-alabaster">
                {placedOrderNumber
                  ? `Order ${placedOrderNumber} Saved`
                  : "Your bag is empty"}
              </p>
              <p className="text-sm text-ash mt-1 max-w-xs">
                {placedOrderNumber
                  ? "Your order is Awaiting Payment. Complete your chat on WhatsApp and send MoMo only after confirming availability."
                  : "Explore our heavyweight Accra streetwear collection and select your size & design."}
              </p>
              <Link
                href="/shop"
                onClick={() => {
                  setPlacedOrderNumber(null);
                  closeDrawer();
                }}
                className="mt-6 inline-flex items-center justify-center min-h-[44px] px-6 bg-gold text-alabaster font-semibold text-sm uppercase tracking-wider hover:bg-gold-light transition-colors"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-3.5 p-3 bg-obsidian/60 border border-borderline"
              >
                <Link
                  href={`/product/${item.slug}`}
                  onClick={closeDrawer}
                  className="relative w-20 h-24 shrink-0 bg-graphite overflow-hidden"
                >
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-ash">
                      BLACKARENA
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeDrawer}
                        className="text-sm font-medium text-alabaster hover:text-gold truncate"
                      >
                        {item.productName}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        aria-label={`Remove ${item.productName}`}
                        className="p-1 text-ash hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-ash mt-0.5">
                      Size: <span className="text-alabaster">{item.size === "ONE_SIZE" ? "One size" : item.size}</span> &bull;{" "}
                      <span>{item.design}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-borderline bg-graphite">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="w-8 h-8 flex items-center justify-center text-alabaster hover:text-gold"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantId, item.quantity + 1)
                        }
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Increase quantity"
                        className="w-8 h-8 flex items-center justify-center text-alabaster hover:text-gold disabled:opacity-30"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-alabaster">
                      {formatGhs(item.unitPricePesewas * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-borderline bg-obsidian space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ash">Subtotal</span>
              <span className="text-base font-bold text-alabaster">
                {formatGhs(estimatedSubtotalPesewas)}
              </span>
            </div>

            {showCheckoutForm ? (
              <div className="space-y-2 pt-1">
                <WhatsAppOrderCheckout
                  compact
                  items={items.map((item) => ({
                    variantId: item.variantId,
                    productName: item.productName,
                    design: item.design,
                    size: item.size,
                    quantity: item.quantity,
                    unitPricePesewas: item.unitPricePesewas,
                  }))}
                  buttonLabel="Confirm & Order on WhatsApp"
                  onOrderSaved={(orderNum) => {
                    setPlacedOrderNumber(orderNum);
                    setShowCheckoutForm(false);
                    clearCart();
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowCheckoutForm(false)}
                  className="w-full text-[11px] text-ash hover:text-alabaster py-1"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <p className="text-xs text-ash">
                  You&apos;ll confirm delivery and payment with us on WhatsApp.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Link
                    href="/cart"
                    onClick={closeDrawer}
                    className="min-h-[46px] flex items-center justify-center border border-borderline bg-charcoal text-xs font-semibold uppercase tracking-wider text-alabaster hover:border-gold transition-colors"
                  >
                    View Order List
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowCheckoutForm(true)}
                    className="min-h-[46px] px-3 flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    Order all on WhatsApp
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

