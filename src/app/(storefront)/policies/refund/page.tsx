import React from "react";

export const metadata = {
  title: "Refund & Returns Policy",
};

export default function RefundPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="liquid-glass rounded-3xl p-6 sm:p-10 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Store Policies
        </p>
        <h1 className="font-display text-3xl font-bold text-alabaster">
          Refund &amp; Returns Policy
        </h1>
        <p className="text-sm text-ash leading-relaxed">
          Placeholder text — edit before launch. Items must be unworn, unwashed, with original tags attached within 7 days of delivery for an exchange or store credit.
        </p>
        <p className="text-sm text-ash leading-relaxed">
          To request a return or size exchange, reach out via our Contact page with your order number and phone number.
        </p>
      </div>
    </div>
  );
}
