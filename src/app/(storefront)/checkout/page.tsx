"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Script from "next/script";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  CreditCard,
  HelpCircle,
  Lock,
  Smartphone,
  Tag,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatGhs } from "@/lib/pricing";
import { GHANA_REGIONS } from "@/lib/constants";

declare global {
  interface Window {
    PaystackPop?: {
      setup: (options: {
        key: string;
        email: string;
        amount: number;
        currency: string;
        ref: string;
        channels: string[];
        callback: (response: { reference: string }) => void;
        onClose: () => void;
      }) => { openIframe: () => void };
    };
  }
}

interface ShippingMethod {
  id: string;
  label: string;
  feePesewas: number;
  freeAbovePesewas: number | null;
}

const REMEMBER_DETAILS_KEY = "blackarena_checkout_remember_v1";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, hydrated } = useCart();
  const subtotalPesewas = useMemo(
    () => items.reduce((sum, i) => sum + i.unitPricePesewas * i.quantity, 0),
    [items]
  );

  // Collapsible summaries
  const [topSummaryOpen, setTopSummaryOpen] = useState(false);
  const [bottomBreakdownOpen, setBottomBreakdownOpen] = useState(false);

  // Discount state
  const [discountBoxOpen, setDiscountBoxOpen] = useState(false);
  const [discountInput, setDiscountInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    discountPesewas: number;
  } | null>(null);
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [discountLoading, setDiscountLoading] = useState(false);

  // Contact
  const [email, setEmail] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false); // Always unchecked by default

  // Delivery
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryApartment, setDeliveryApartment] = useState("");
  const [deliveryCity, setDeliveryCity] = useState("");
  const [deliveryRegion, setDeliveryRegion] = useState("GREATER_ACCRA");
  const [ghanaPostGps, setGhanaPostGps] = useState("");
  const [phone, setPhone] = useState("");
  const [showPhoneHint, setShowPhoneHint] = useState(false);
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [rememberDetails, setRememberDetails] = useState(false);

  // Shipping methods
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([
    { id: "standard", label: "Standard", feePesewas: 0, freeAbovePesewas: null },
  ]);
  const [shippingMethodId, setShippingMethodId] = useState("standard");

  // Payment method (Card preselected)
  const [paymentMethod, setPaymentMethod] = useState<"CARD" | "MOMO">("CARD");

  // Submission & Pending MoMo state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingState, setPendingState] = useState<{
    orderNumber: string;
    reference: string;
    method: "CARD" | "MOMO";
    message: string;
  } | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load remembered details from localStorage only
  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_DETAILS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.email) setEmail(parsed.email);
        if (parsed.firstName) setFirstName(parsed.firstName);
        if (parsed.lastName) setLastName(parsed.lastName);
        if (parsed.deliveryAddress) setDeliveryAddress(parsed.deliveryAddress);
        if (parsed.deliveryApartment) setDeliveryApartment(parsed.deliveryApartment);
        if (parsed.deliveryCity) setDeliveryCity(parsed.deliveryCity);
        if (parsed.deliveryRegion) setDeliveryRegion(parsed.deliveryRegion);
        if (parsed.ghanaPostGps) setGhanaPostGps(parsed.ghanaPostGps);
        if (parsed.phone) setPhone(parsed.phone);
        setRememberDetails(true);
      }
    } catch {
      // Ignore corrupt localStorage
    }
  }, []);

  // Load configurable shipping methods
  useEffect(() => {
    fetch("/api/shipping")
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json?.data) && json.data.length > 0) {
          setShippingMethods(json.data);
          setShippingMethodId(json.data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  const selectedShipping = useMemo(
    () =>
      shippingMethods.find((m) => m.id === shippingMethodId) ??
      shippingMethods[0],
    [shippingMethods, shippingMethodId]
  );

  const shippingFeePesewas = useMemo(() => {
    if (!selectedShipping) return 0;
    if (
      selectedShipping.freeAbovePesewas !== null &&
      subtotalPesewas >= selectedShipping.freeAbovePesewas
    ) {
      return 0;
    }
    return selectedShipping.feePesewas;
  }, [selectedShipping, subtotalPesewas]);

  const discountPesewas = appliedDiscount?.discountPesewas ?? 0;
  const grandTotalPesewas = Math.max(
    0,
    subtotalPesewas - discountPesewas + shippingFeePesewas
  );

  const totalItemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleApplyDiscount = async () => {
    setDiscountError(null);
    const code = discountInput.trim();
    if (!code) {
      setDiscountError("Enter a discount code.");
      return;
    }
    setDiscountLoading(true);
    try {
      const res = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotalPesewas }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setDiscountError(data?.error?.message || "Invalid discount code.");
        setAppliedDiscount(null);
      } else {
        setAppliedDiscount({
          code: data.data.code,
          discountPesewas: data.data.discountPesewas,
        });
      }
    } catch {
      setDiscountError("Could not verify code. Try again.");
    } finally {
      setDiscountLoading(false);
    }
  };

  const checkOrderStatus = async (orderNumber: string, reference: string) => {
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderNumber)}?reference=${encodeURIComponent(reference)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return false;
      const json = await res.json();
      if (json?.data?.status === "PAID") {
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        router.push(
          `/order/${encodeURIComponent(orderNumber)}?reference=${encodeURIComponent(reference)}`
        );
        return true;
      }
    } catch {
      // Ignore transient poll error
    }
    return false;
  };

  const startPollingStatus = (
    orderNumber: string,
    reference: string,
    method: "CARD" | "MOMO"
  ) => {
    setPendingState({
      orderNumber,
      reference,
      method,
      message:
        method === "MOMO"
          ? "Waiting for approval on your phone..."
          : "Verifying your card payment...",
    });
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    let ticks = 0;
    pollTimerRef.current = setInterval(async () => {
      ticks++;
      const paid = await checkOrderStatus(orderNumber, reference);
      if (paid || ticks >= 24) {
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      }
    }, 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (rememberDetails) {
        localStorage.setItem(
          REMEMBER_DETAILS_KEY,
          JSON.stringify({
            email,
            firstName,
            lastName,
            deliveryAddress,
            deliveryApartment,
            deliveryCity,
            deliveryRegion,
            ghanaPostGps,
            phone,
          })
        );
      } else {
        localStorage.removeItem(REMEMBER_DETAILS_KEY);
      }
    } catch {
      // Ignore storage error
    }

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          customer: {
            firstName,
            lastName,
            email,
            marketingOptIn,
            phone,
            deliveryRegion,
            deliveryCity,
            deliveryAddress,
            deliveryApartment: deliveryApartment || null,
            ghanaPostGps: ghanaPostGps || null,
            deliveryNotes: deliveryNotes || null,
          },
          shippingMethodId,
          discountCode: appliedDiscount?.code ?? null,
          payment: { method: paymentMethod },
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(
          data?.error?.message || "Please review your details and try again."
        );
        setSubmitting(false);
        return;
      }

      const { orderNumber, totalPesewas, channels, paystack } = data.data;
      const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "";

      // Local simulator fallback
      if (
        !publicKey ||
        publicKey.startsWith("sk_test_local") ||
        publicKey.startsWith("pk_test_local") ||
        paystack.authorizationUrl.includes("/checkout/sandbox")
      ) {
        window.location.href = paystack.authorizationUrl;
        return;
      }

      // Open Paystack Inline popup restricted to chosen channel
      if (window.PaystackPop) {
        const handler = window.PaystackPop.setup({
          key: publicKey,
          email: data.data.email,
          amount: totalPesewas,
          currency: "GHS",
          ref: paystack.reference,
          channels,
          callback: () => {
            startPollingStatus(orderNumber, paystack.reference, paymentMethod);
          },
          onClose: () => {
            setSubmitting(false);
            setPendingState({
              orderNumber,
              reference: paystack.reference,
              method: paymentMethod,
              message:
                paymentMethod === "MOMO"
                  ? "Payment window closed. If you approved MoMo on your phone, tap Check Status below."
                  : "Payment window closed before completion. You can retry or check status.",
            });
          },
        });
        handler.openIframe();
        return;
      }

      // Hosted fallback if inline script blocked
      window.location.href = paystack.authorizationUrl;
    } catch {
      setErrorMsg("Network error. Please check your connection and try again.");
      setSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-ash text-sm">
        Loading checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Your bag is empty</h1>
        <p className="text-sm text-ash">Add pieces to your bag before checking out.</p>
        <Link
          href="/shop"
          className="inline-flex min-h-[46px] px-6 rounded-full liquid-btn-primary text-alabaster font-bold text-xs uppercase tracking-wider items-center justify-center"
        >
          Shop Collection
        </Link>
      </div>
    );
  }

  return (
    <>
      <Script src="https://js.paystack.co/v1/inline.js" strategy="afterInteractive" />

      <div className="max-w-xl mx-auto px-4 py-6 sm:py-10 space-y-6">
        {/* a. HEADER */}
        <header className="flex items-center justify-between border-b border-borderline pb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-[0.16em] text-alabaster"
          >
            <Image
              src="/logo.jpg"
              alt="Black Arena"
              width={28}
              height={28}
              className="w-7 h-7 rounded-full object-cover border border-white/25"
            />
            <span>
              BLACK<span className="text-crimson-light">ARENA</span>
            </span>
          </Link>
          <Link
            href="/cart"
            className="text-xs font-semibold text-ash hover:text-alabaster inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to cart
          </Link>
        </header>

        {/* b. ORDER SUMMARY BAR (collapsible) */}
        <section className="liquid-glass rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setTopSummaryOpen((v) => !v)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-medium text-alabaster"
          >
            <span className="inline-flex items-center gap-2">
              Order summary
              {topSummaryOpen ? (
                <ChevronUp className="w-4 h-4 text-ash" />
              ) : (
                <ChevronDown className="w-4 h-4 text-ash" />
              )}
            </span>
            <span className="font-bold text-alabaster">
              {formatGhs(grandTotalPesewas)}
            </span>
          </button>

          {topSummaryOpen && (
            <div className="px-4 pb-4 pt-2 border-t border-borderline space-y-4">
              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.variantId} className="flex items-center gap-3 text-xs">
                    <div className="relative w-12 h-14 bg-graphite border border-borderline rounded-lg overflow-hidden shrink-0">
                      {item.imageUrl && (
                        <Image
                          src={item.imageUrl}
                          alt={item.productName}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      )}
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gold text-alabaster text-[10px] font-bold flex items-center justify-center">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-alabaster truncate">
                        {item.productName}
                      </p>
                      <p className="text-ash">
                        {item.design} / {item.size === "ONE_SIZE" ? "One size" : item.size}
                      </p>
                    </div>
                    <span className="font-semibold text-alabaster shrink-0">
                      {formatGhs(item.unitPricePesewas * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Add discount */}
              <div>
                {!discountBoxOpen && !appliedDiscount ? (
                  <button
                    type="button"
                    onClick={() => setDiscountBoxOpen(true)}
                    className="text-xs font-semibold text-gold hover:underline inline-flex items-center gap-1.5"
                  >
                    <Tag className="w-3.5 h-3.5" /> Add discount
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={discountInput}
                        onChange={(e) => setDiscountInput(e.target.value.toUpperCase())}
                        placeholder="Discount code"
                        className="flex-1 min-h-[40px] px-3 bg-obsidian/80 border border-borderline rounded-lg text-xs text-alabaster focus:outline-none focus:border-gold"
                      />
                      <button
                        type="button"
                        onClick={handleApplyDiscount}
                        disabled={discountLoading}
                        className="min-h-[40px] px-4 rounded-lg bg-graphite border border-borderline text-xs font-semibold text-alabaster hover:border-gold disabled:opacity-50"
                      >
                        {discountLoading ? "..." : "Apply"}
                      </button>
                    </div>
                    {discountError && (
                      <p className="text-xs text-red-400">{discountError}</p>
                    )}
                    {appliedDiscount && (
                      <div className="flex items-center justify-between text-xs text-emerald-400">
                        <span>Code {appliedDiscount.code} applied</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedDiscount(null);
                            setDiscountInput("");
                          }}
                          className="underline text-ash hover:text-alabaster"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t border-borderline pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-ash">
                  <span>Subtotal</span>
                  <span className="text-alabaster">{formatGhs(subtotalPesewas)}</span>
                </div>
                {appliedDiscount && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount ({appliedDiscount.code})</span>
                    <span>-{formatGhs(appliedDiscount.discountPesewas)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ash">
                  <span>Shipping</span>
                  <span className="text-alabaster">
                    {shippingFeePesewas === 0 ? "Free" : formatGhs(shippingFeePesewas)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-alabaster pt-1.5 border-t border-borderline">
                  <span>Total</span>
                  <span>GHS {formatGhs(grandTotalPesewas)}</span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Pending MoMo / Closed Popup Recovery Banner */}
        {pendingState && (
          <div className="liquid-glass rounded-2xl p-4 border-gold/60 space-y-3">
            <p className="text-sm font-semibold text-alabaster">
              {pendingState.message}
            </p>
            <p className="text-xs text-ash">
              Order <span className="font-mono text-alabaster">{pendingState.orderNumber}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  checkOrderStatus(pendingState.orderNumber, pendingState.reference)
                }
                className="min-h-[40px] px-4 rounded-full liquid-btn-primary text-alabaster text-xs font-bold uppercase tracking-wider"
              >
                Check Payment Status
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pollTimerRef.current) clearInterval(pollTimerRef.current);
                  setPendingState(null);
                  setSubmitting(false);
                }}
                className="min-h-[40px] px-4 rounded-full liquid-glass-pill text-alabaster text-xs font-semibold"
              >
                Cancel / Retry
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/40 text-xs text-red-300 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* c. CONTACT */}
          <section className="liquid-glass rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-alabaster">
              Contact
            </h2>
            <div>
              <label htmlFor="checkout-email" className="block text-xs text-ash mb-1">
                Email (for receipt &amp; Paystack) *
              </label>
              <input
                id="checkout-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[44px] px-3.5 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
              />
            </div>
            <label className="flex items-center gap-2.5 text-xs text-ash cursor-pointer select-none">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="w-4 h-4 accent-red-600"
              />
              <span>Email me with news and offers</span>
            </label>
          </section>

          {/* d. DELIVERY */}
          <section className="liquid-glass rounded-2xl p-5 space-y-3.5">
            <h2 className="font-display text-base font-bold text-alabaster">
              Delivery
            </h2>

            <div>
              <label className="block text-xs text-ash mb-1">Country / Region</label>
              <input
                type="text"
                readOnly
                value="Ghana"
                className="w-full min-h-[44px] px-3.5 bg-obsidian/50 border border-borderline rounded-xl text-sm text-ash"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="first-name" className="block text-xs text-ash mb-1">
                  First name *
                </label>
                <input
                  id="first-name"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <label htmlFor="last-name" className="block text-xs text-ash mb-1">
                  Last name *
                </label>
                <input
                  id="last-name"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
                />
              </div>
            </div>

            <div>
              <label htmlFor="address" className="block text-xs text-ash mb-1">
                Address *
              </label>
              <input
                id="address"
                type="text"
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Street name and house number"
                className="w-full min-h-[44px] px-3.5 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
              />
            </div>

            <div>
              <label htmlFor="apartment" className="block text-xs text-ash mb-1">
                Apartment, house number or landmark (optional)
              </label>
              <input
                id="apartment"
                type="text"
                value={deliveryApartment}
                onChange={(e) => setDeliveryApartment(e.target.value)}
                className="w-full min-h-[44px] px-3.5 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="city" className="block text-xs text-ash mb-1">
                  City / town *
                </label>
                <input
                  id="city"
                  type="text"
                  required
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                  placeholder="e.g. East Legon, Accra"
                  className="w-full min-h-[44px] px-3.5 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
                />
              </div>
              <div>
                <label htmlFor="region" className="block text-xs text-ash mb-1">
                  Region *
                </label>
                <select
                  id="region"
                  value={deliveryRegion}
                  onChange={(e) => setDeliveryRegion(e.target.value)}
                  className="w-full min-h-[44px] px-3 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
                >
                  {GHANA_REGIONS.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="gps" className="block text-xs text-ash mb-1">
                GhanaPost GPS address (optional)
              </label>
              <input
                id="gps"
                type="text"
                value={ghanaPostGps}
                onChange={(e) => setGhanaPostGps(e.target.value)}
                placeholder="e.g. GA-184-2910"
                className="w-full min-h-[44px] px-3.5 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="phone" className="text-xs text-ash">
                  Phone (Ghana: 0XXXXXXXXX or +233XXXXXXXXX) *
                </label>
                <button
                  type="button"
                  onClick={() => setShowPhoneHint((v) => !v)}
                  aria-label="Phone number info"
                  className="text-ash hover:text-alabaster"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              </div>
              {showPhoneHint && (
                <p className="text-[11px] text-ash mb-1.5 bg-obsidian/60 p-2 rounded-lg border border-borderline">
                  The courier may call this number when arriving with your delivery.
                </p>
              )}
              <input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="024 123 4567"
                className="w-full min-h-[44px] px-3.5 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
              />
            </div>

            <div>
              <label htmlFor="notes" className="block text-xs text-ash mb-1">
                Delivery notes (optional)
              </label>
              <input
                id="notes"
                type="text"
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder="Gate instructions or preferred time"
                className="w-full min-h-[44px] px-3.5 bg-obsidian/80 border border-borderline rounded-xl text-sm text-alabaster focus:outline-none focus:border-gold"
              />
            </div>
          </section>

          {/* e. SHIPPING METHOD */}
          <section className="liquid-glass rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-alabaster">
              Shipping method
            </h2>
            <div className="space-y-2">
              {shippingMethods.map((m) => {
                const fee =
                  m.freeAbovePesewas !== null && subtotalPesewas >= m.freeAbovePesewas
                    ? 0
                    : m.feePesewas;
                const active = shippingMethodId === m.id;
                return (
                  <label
                    key={m.id}
                    className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      active
                        ? "border-gold bg-graphite"
                        : "border-borderline bg-obsidian/60"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 text-sm text-alabaster">
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={active}
                        onChange={() => setShippingMethodId(m.id)}
                        className="accent-red-600"
                      />
                      <span>{m.label}</span>
                    </span>
                    <span className="text-sm font-semibold text-alabaster">
                      {fee === 0 ? "Free" : formatGhs(fee)}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* f. PAYMENT */}
          <section className="liquid-glass rounded-2xl p-5 space-y-3">
            <div>
              <h2 className="font-display text-base font-bold text-alabaster">
                Payment
              </h2>
              <p className="text-xs text-ash flex items-center gap-1.5 mt-0.5">
                <Lock className="w-3.5 h-3.5 text-gold" /> All transactions are secure and encrypted.
              </p>
            </div>

            <div className="border border-borderline rounded-xl overflow-hidden divide-y divide-borderline">
              {/* Card */}
              <div className={paymentMethod === "CARD" ? "bg-graphite" : "bg-obsidian/60"}>
                <label className="flex items-center justify-between p-3.5 cursor-pointer">
                  <span className="inline-flex items-center gap-2.5 text-sm font-medium text-alabaster">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "CARD"}
                      onChange={() => setPaymentMethod("CARD")}
                      className="accent-red-600"
                    />
                    <CreditCard className="w-4 h-4 text-gold" />
                    <span>Card</span>
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ash">
                    Visa &bull; Mastercard
                  </span>
                </label>
                {paymentMethod === "CARD" && (
                  <p className="px-10 pb-3.5 text-xs text-ash">
                    You&apos;ll enter your card details securely on the next screen.
                  </p>
                )}
              </div>

              {/* Mobile Money */}
              <div className={paymentMethod === "MOMO" ? "bg-graphite" : "bg-obsidian/60"}>
                <label className="flex items-center justify-between p-3.5 cursor-pointer">
                  <span className="inline-flex items-center gap-2.5 text-sm font-medium text-alabaster">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === "MOMO"}
                      onChange={() => setPaymentMethod("MOMO")}
                      className="accent-red-600"
                    />
                    <Smartphone className="w-4 h-4 text-gold" />
                    <span>Mobile Money</span>
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ash">
                    MTN &bull; Telecel &bull; AT
                  </span>
                </label>
                {paymentMethod === "MOMO" && (
                  <p className="px-10 pb-3.5 text-xs text-ash">
                    You&apos;ll approve the payment on your phone.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* g. REMEMBER DETAILS (localStorage only) */}
          <label className="flex items-center gap-2.5 text-xs text-ash cursor-pointer select-none px-1">
            <input
              type="checkbox"
              checked={rememberDetails}
              onChange={(e) => setRememberDetails(e.target.checked)}
              className="w-4 h-4 accent-red-600"
            />
            <span>Remember my details on this device</span>
          </label>

          {/* h. TOTAL ROW + PAY NOW + POLICIES */}
          <section className="liquid-glass rounded-2xl p-5 space-y-4">
            <button
              type="button"
              onClick={() => setBottomBreakdownOpen((v) => !v)}
              className="w-full flex items-center justify-between text-sm"
            >
              <span className="inline-flex items-center gap-2.5">
                <span className="relative w-10 h-10 rounded-lg overflow-hidden border border-borderline bg-graphite shrink-0">
                  {items[0]?.imageUrl && (
                    <Image
                      src={items[0].imageUrl}
                      alt={items[0].productName}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  )}
                </span>
                <span className="text-ash">
                  {totalItemCount} {totalItemCount === 1 ? "item" : "items"}
                </span>
                {bottomBreakdownOpen ? (
                  <ChevronUp className="w-4 h-4 text-ash" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-ash" />
                )}
              </span>
              <span className="font-bold text-alabaster">
                <span className="text-xs text-ash font-normal mr-1.5">GHS</span>
                {formatGhs(grandTotalPesewas)}
              </span>
            </button>

            {bottomBreakdownOpen && (
              <div className="border-t border-borderline pt-3 space-y-1 text-xs text-ash">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-alabaster">{formatGhs(subtotalPesewas)}</span>
                </div>
                {appliedDiscount && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount ({appliedDiscount.code})</span>
                    <span>-{formatGhs(appliedDiscount.discountPesewas)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="text-alabaster">
                    {shippingFeePesewas === 0 ? "Free" : formatGhs(shippingFeePesewas)}
                  </span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[54px] rounded-full liquid-btn-primary text-alabaster font-bold text-sm uppercase tracking-wider disabled:opacity-50 cursor-pointer transition-all duration-300"
            >
              {submitting ? "Processing..." : `Pay ${formatGhs(grandTotalPesewas)}`}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-ash pt-1">
              <Link href="/policies/refund" className="hover:text-alabaster underline">
                Refund policy
              </Link>
              <Link href="/policies/shipping" className="hover:text-alabaster underline">
                Shipping policy
              </Link>
              <Link href="/policies/privacy" className="hover:text-alabaster underline">
                Privacy policy
              </Link>
              <Link href="/policies/terms" className="hover:text-alabaster underline">
                Terms of service
              </Link>
            </div>
          </section>
        </form>
      </div>
    </>
  );
}
