import React from "react";

export const metadata = {
  title: "Shipping Policy",
};

export default function ShippingPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="liquid-glass rounded-3xl p-6 sm:p-10 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Store Policies
        </p>
        <h1 className="font-display text-3xl font-bold text-alabaster">
          Shipping Policy
        </h1>
        <p className="text-sm text-ash leading-relaxed">
          Placeholder text — edit before launch. Orders are dispatched from Accra across all 16 regions of Ghana.
        </p>
        <p className="text-sm text-ash leading-relaxed">
          Delivery fees and estimated transit times are confirmed with you directly on WhatsApp before dispatch. Our courier may call your provided phone number on arrival.
        </p>
      </div>
    </div>
  );
}
