"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Smartphone } from "lucide-react";
import { formatGhs } from "@/lib/pricing";
import {
  buildSavedOrderWhatsAppMessage,
  buildWhatsAppUrl,
  MOMO_ACCOUNT_NAME,
  MOMO_MERCHANT_PHONE,
} from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/layout/FloatingWhatsAppButton";

export interface CheckoutOrderItem {
  variantId: string;
  productName: string;
  design?: string | null;
  size?: string | null;
  quantity: number;
  unitPricePesewas: number;
}

interface SavedOrderSummary {
  orderNumber: string;
  totalPesewas: number;
  whatsappUrl: string;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ba-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function WhatsAppOrderCheckout({
  items,
  disabled = false,
  disabledLabel,
  buttonLabel = "Order on WhatsApp",
  compact = false,
  onOrderSaved,
}: {
  items: CheckoutOrderItem[];
  disabled?: boolean;
  disabledLabel?: string;
  buttonLabel?: string;
  compact?: boolean;
  onOrderSaved?: (orderNumber: string) => void;
}) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOrder, setSavedOrder] = useState<SavedOrderSummary | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createIdempotencyKey()
  );

  // Reset idempotency key if cart items change
  const itemsSignature = useMemo(
    () =>
      items.map((i) => `${i.variantId}:${i.quantity}`).join("|"),
    [items]
  );
  const [lastSignature, setLastSignature] = useState(itemsSignature);
  if (itemsSignature !== lastSignature) {
    setLastSignature(itemsSignature);
    setIdempotencyKey(createIdempotencyKey());
    if (savedOrder) setSavedOrder(null);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || submitting || items.length === 0) return;

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();

    if (cleanName.length < 2) {
      setError("Please enter your full name before ordering.");
      return;
    }
    if (cleanPhone.replace(/[\s\-().]/g, "").length < 9) {
      setError("Please enter a valid Ghana or international phone number.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: cleanName,
          customerPhone: cleanPhone,
          idempotencyKey,
          deliveryNotes: deliveryNotes.trim() || undefined,
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data?.orderNumber) {
        throw new Error(
          json?.error?.message ||
            "Could not save your order. Please check your details and try again."
        );
      }

      const orderData = json.data;
      const message = buildSavedOrderWhatsAppMessage({
        orderNumber: orderData.orderNumber,
        customerName: orderData.customerName,
        customerPhone: orderData.customerPhone,
        items: orderData.items ?? items,
      });
      const whatsappUrl = buildWhatsAppUrl(message);

      setSavedOrder({
        orderNumber: orderData.orderNumber,
        totalPesewas: orderData.totalPesewas,
        whatsappUrl,
      });

      // Open WhatsApp only AFTER the order is safely saved in Supabase
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      onOrderSaved?.(orderData.orderNumber);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to place order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (savedOrder) {
    return (
      <div className="p-4 bg-emerald-500/10 border border-emerald-500/40 space-y-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Order Saved — Awaiting Payment
            </p>
            <p className="text-sm font-mono font-bold text-alabaster mt-0.5">
              {savedOrder.orderNumber}
            </p>
            <p className="text-xs text-ash mt-1">
              Total: <span className="text-alabaster font-semibold">{formatGhs(savedOrder.totalPesewas)}</span>
            </p>
          </div>
        </div>

        <div className="p-2.5 bg-obsidian/70 border border-borderline text-xs text-ash space-y-1">
          <p className="text-alabaster font-semibold flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-gold" />
            Mobile Money Instructions
          </p>
          <p>
            MoMo Number: <span className="text-alabaster font-mono font-semibold">{MOMO_MERCHANT_PHONE}</span> ({MOMO_ACCOUNT_NAME})
          </p>
          <p>
            Use <span className="text-gold font-mono">{savedOrder.orderNumber}</span> as reference after confirming availability on WhatsApp. Payment is verified manually by our team.
          </p>
        </div>

        <a
          href={savedOrder.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[44px] px-4 bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
        >
          <WhatsAppIcon className="w-4 h-4 shrink-0" />
          Open WhatsApp Chat
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className={compact ? "space-y-2" : "space-y-2.5"}>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-ash mb-1">
            Full Name <span className="text-gold">*</span>
          </label>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Kwame Mensah"
            className="w-full min-h-[42px] px-3 bg-obsidian border border-borderline text-sm text-alabaster placeholder:text-ash/60 focus:outline-none focus:border-gold"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-ash mb-1">
            Phone / WhatsApp Number <span className="text-gold">*</span>
          </label>
          <input
            type="tel"
            required
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="e.g. 0544946309"
            className="w-full min-h-[42px] px-3 bg-obsidian border border-borderline text-sm text-alabaster placeholder:text-ash/60 focus:outline-none focus:border-gold"
          />
        </div>

        {!compact && (
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ash mb-1">
              Delivery Note (Optional)
            </label>
            <input
              type="text"
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder="Location or delivery preference"
              className="w-full min-h-[40px] px-3 bg-obsidian border border-borderline text-xs text-alabaster placeholder:text-ash/60 focus:outline-none focus:border-gold"
            />
          </div>
        )}
      </div>

      {/* Mobile Money Payment Instructions */}
      <div className="p-2.5 bg-obsidian/70 border border-borderline text-[11px] text-ash space-y-1">
        <p className="text-alabaster font-semibold flex items-center gap-1.5">
          <Smartphone className="w-3.5 h-3.5 text-gold shrink-0" />
          Payment Method: Mobile Money (MoMo)
        </p>
        <p>
          MoMo: <span className="text-alabaster font-mono">{MOMO_MERCHANT_PHONE}</span> ({MOMO_ACCOUNT_NAME}). Confirm stock on WhatsApp before paying. Orders stay <span className="text-alabaster">Awaiting Payment</span> until verified.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-2.5 bg-red-500/10 border border-red-500/40 text-xs text-red-300"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={disabled || submitting || items.length === 0}
        className="w-full min-h-[48px] px-4 bg-[#25D366] hover:bg-[#1EBE5D] disabled:bg-graphite disabled:text-ash disabled:border disabled:border-borderline disabled:cursor-not-allowed text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <WhatsAppIcon className="w-4 h-4 shrink-0" />
        {submitting
          ? "Saving Order..."
          : disabled && disabledLabel
            ? disabledLabel
            : buttonLabel}
      </button>

      <p className="text-[11px] text-ash text-center">
        You&apos;ll confirm delivery and payment with us on WhatsApp.
      </p>
    </form>
  );
}
