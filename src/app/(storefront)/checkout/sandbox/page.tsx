"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, ShieldAlert, Smartphone, CreditCard } from "lucide-react";

function SandboxInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") ?? "";
  const orderNumber = searchParams.get("orderNumber") ?? "";
  const method = searchParams.get("method") ?? "MOMO";
  const network = searchParams.get("network") ?? "MTN";

  const [loading, setLoading] = useState<"approve" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const triggerOutcome = async (action: "approve" | "decline") => {
    setLoading(action);
    setError(null);

    try {
      const res = await fetch("/api/checkout/sandbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, action }),
      });

      if (!res.ok) {
        const d = await res.json().catch(() => null);
        throw new Error(d?.error?.message || "Simulator request failed.");
      }

      router.push(
        `/order/${encodeURIComponent(orderNumber)}?reference=${encodeURIComponent(reference)}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation error");
      setLoading(null);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-14">
      <div className="bg-charcoal border border-gold/50 p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-borderline pb-4">
          <div>
            <span className="px-2 py-0.5 bg-gold/20 text-gold text-[10px] font-bold uppercase tracking-widest">
              Local Dev Sandbox
            </span>
            <h1 className="font-display text-xl font-bold text-alabaster mt-2">
              Paystack Ghana Simulator
            </h1>
          </div>
          {method === "MOMO" ? (
            <Smartphone className="w-7 h-7 text-gold" />
          ) : (
            <CreditCard className="w-7 h-7 text-gold" />
          )}
        </div>

        <div className="text-sm space-y-1.5 bg-obsidian p-4 border border-borderline">
          <div className="flex justify-between">
            <span className="text-ash">Order Number</span>
            <span className="font-mono text-alabaster">{orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ash">Gateway Ref</span>
            <span className="font-mono text-xs text-alabaster">{reference}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ash">Selected Rail</span>
            <span className="text-gold font-semibold">
              {method === "MOMO" ? `Mobile Money (${network})` : "Bank Card (GHS)"}
            </span>
          </div>
        </div>

        <p className="text-xs text-ash leading-relaxed">
          Clicking <strong className="text-alabaster">Simulate Approval</strong> dispatches a real{" "}
          <code className="text-gold">HMAC-SHA512</code> signed{" "}
          <code className="text-gold">charge.success</code> webhook to{" "}
          <code>/api/webhooks/paystack</code>, verifying totals and decrementing variant stock atomically.
        </p>

        {error && (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 p-3">
            {error}
          </p>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={loading !== null}
            onClick={() => triggerOutcome("approve")}
            className="w-full min-h-[50px] bg-emerald-500 text-obsidian font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {loading === "approve"
              ? "Sending Signed Webhook..."
              : `Simulate ${method === "MOMO" ? `${network} MoMo PIN` : "3DS Card"} Approval`}
          </button>

          <button
            type="button"
            disabled={loading !== null}
            onClick={() => triggerOutcome("decline")}
            className="w-full min-h-[46px] bg-graphite border border-red-500/40 text-red-300 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            {loading === "decline"
              ? "Simulating Decline..."
              : "Simulate Failed / Declined Charge"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SandboxCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-16">
          <div className="h-72 bg-charcoal border border-borderline animate-pulse" />
        </div>
      }
    >
      <SandboxInner />
    </Suspense>
  );
}

