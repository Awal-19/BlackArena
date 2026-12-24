"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MessageCircle,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatGhs, getRegionLabel } from "@/lib/pricing";

export interface OrderSummaryView {
  orderNumber: string;
  status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "EXPIRED";
  paymentStatus: "INITIALIZED" | "SUCCESS" | "FAILED" | "ABANDONED";
  customerName: string;
  customerPhoneMasked: string;
  deliveryCity: string;
  deliveryRegion: string;
  paymentMethod: "MOMO" | "CARD";
  momoNetwork: "MTN" | "TELECEL" | "AT" | null;
  subtotalPesewas: number;
  deliveryFeePesewas: number;
  totalPesewas: number;
  paidAt: string | null;
  items: Array<{
    id: string;
    productName: string;
    size: string;
    design: string;
    quantity: number;
    unitPricePesewas: number;
    lineTotalPesewas: number;
  }>;
}

export function OrderConfirmationClient({
  initialOrder,
  reference,
}: {
  initialOrder: OrderSummaryView;
  reference?: string;
}) {
  const { clearCart } = useCart();
  const [order, setOrder] = useState<OrderSummaryView>(initialOrder);
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);

  const isConfirmed =
    order.status === "PAID" ||
    order.status === "SHIPPED" ||
    order.status === "DELIVERED";
  const isFailed =
    order.paymentStatus === "FAILED" ||
    order.paymentStatus === "ABANDONED" ||
    order.status === "CANCELLED" ||
    order.status === "EXPIRED";

  // Clear localStorage cart as soon as payment is confirmed
  useEffect(() => {
    if (isConfirmed) {
      clearCart();
    }
  }, [isConfirmed, clearCart]);

  const refreshOrderStatus = useCallback(async () => {
    setChecking(true);
    try {
      const qs = reference ? `?reference=${encodeURIComponent(reference)}` : "";
      const res = await fetch(
        `/api/orders/${encodeURIComponent(order.orderNumber)}${qs}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          setOrder(json.data);
        }
      }
    } catch {
      // ignore transient network error
    } finally {
      setChecking(false);
    }
  }, [order.orderNumber, reference]);

  // Poll up to 15 times (every 4s = 60s) while PENDING and not yet FAILED
  useEffect(() => {
    if (isConfirmed || isFailed) return;
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      if (attempts > 15) {
        clearInterval(timer);
        return;
      }
      refreshOrderStatus();
    }, 4000);
    return () => clearInterval(timer);
  }, [isConfirmed, isFailed, refreshOrderStatus]);

  const copyOrderNumber = () => {
    navigator.clipboard?.writeText(order.orderNumber).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const whatsappNumber =
    process.env.NEXT_PUBLIC_BRAND_WHATSAPP || "233240000000";
  const whatsappText = encodeURIComponent(
    `Hi BlackArena, I placed order ${order.orderNumber} (${formatGhs(order.totalPesewas)}).`
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-6">
      {/* Status Banner */}
      <div className="bg-charcoal border border-borderline p-6 sm:p-8">
        {isConfirmed ? (
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" /> Payment Verified &bull;{" "}
              {order.status}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-alabaster">
              Thank you, {order.customerName.split(" ")[0]}!
            </h1>
            <p className="text-sm text-ash leading-relaxed">
              Your BlackArena order is confirmed. A confirmation receipt has been dispatched to{" "}
              <span className="text-alabaster">{order.customerPhoneMasked}</span>.
            </p>
          </div>
        ) : isFailed ? (
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-500/15 border border-red-500/40 text-red-400 text-xs font-bold uppercase tracking-wider">
              <XCircle className="w-4 h-4" /> Payment Not Completed
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-alabaster">
              Your payment did not go through
            </h1>
            <p className="text-sm text-ash leading-relaxed">
              No worries—your bag items are still saved so you can retry with Mobile Money or Card.
            </p>
            <div className="pt-2">
              <Link
                href="/checkout"
                className="inline-flex items-center justify-center min-h-[46px] px-6 bg-gold text-alabaster font-bold text-xs uppercase tracking-wider hover:bg-gold-light"
              >
                Try Payment Again
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Clock className="w-4 h-4 animate-pulse" /> Awaiting Payment Confirmation
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-alabaster">
              Confirming your payment...
            </h1>
            <p className="text-sm text-ash leading-relaxed">
              {order.paymentMethod === "MOMO"
                ? `Please approve the ${order.momoNetwork ?? "Mobile Money"} PIN prompt on your phone. On MTN? Dial *170# -> My Wallet -> My Approvals if the popup hasn't appeared yet.`
                : "We are verifying your card authorization with Paystack."}
            </p>
            <button
              type="button"
              onClick={refreshOrderStatus}
              disabled={checking}
              className="mt-2 inline-flex items-center gap-2 min-h-[44px] px-5 border border-gold text-gold text-xs font-semibold uppercase tracking-wider hover:bg-gold hover:text-obsidian transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 ${checking ? "animate-spin" : ""}`}
              />
              {checking ? "Checking..." : "I've Approved Payment — Refresh"}
            </button>
          </div>
        )}

        {/* Order Number Box */}
        <div className="mt-6 p-4 bg-obsidian border border-borderline flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-ash">
              Order Number (Save for Tracking)
            </p>
            <p className="font-mono text-lg sm:text-xl font-bold text-gold mt-0.5">
              {order.orderNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={copyOrderNumber}
            className="min-h-[40px] px-3.5 bg-charcoal border border-borderline text-xs font-medium text-alabaster hover:border-gold inline-flex items-center gap-1.5"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Itemized Receipt */}
      <div className="bg-charcoal border border-borderline p-6 sm:p-8 space-y-5">
        <h2 className="font-display text-base font-bold uppercase tracking-wider border-b border-borderline pb-3">
          Order Breakdown
        </h2>

        <div className="divide-y divide-borderline">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="py-3 flex items-center justify-between gap-4 text-sm"
            >
              <div>
                <p className="font-medium text-alabaster">{item.productName}</p>
                <p className="text-xs text-ash mt-0.5">
                  Size: {item.size === "ONE_SIZE" ? "One size" : item.size} &bull; Design: {item.design} &times;{" "}
                  {item.quantity}
                </p>
              </div>
              <span className="font-semibold text-alabaster shrink-0">
                {formatGhs(item.lineTotalPesewas)}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-borderline pt-4 space-y-2 text-sm">
          <div className="flex justify-between text-ash">
            <span>Subtotal</span>
            <span className="text-alabaster">
              {formatGhs(order.subtotalPesewas)}
            </span>
          </div>
          <div className="flex justify-between text-ash">
            <span>
              Delivery ({order.deliveryCity},{" "}
              {getRegionLabel(order.deliveryRegion)})
            </span>
            <span className="text-alabaster">
              {formatGhs(order.deliveryFeePesewas)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold pt-2 border-t border-borderline">
            <span className="text-alabaster">Total</span>
            <span className="text-gold">{formatGhs(order.totalPesewas)}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <a
          href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[48px] px-6 bg-graphite border border-borderline text-xs font-semibold uppercase tracking-wider text-alabaster hover:border-gold inline-flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-4 h-4 text-gold" />
          WhatsApp Support ({order.orderNumber})
        </a>

        <Link
          href="/shop"
          className="min-h-[48px] px-6 bg-gold text-alabaster text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center hover:bg-gold-light"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

