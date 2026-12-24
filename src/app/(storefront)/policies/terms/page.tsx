import React from "react";

export const metadata = {
  title: "Terms of Service",
};

export default function TermsPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="liquid-glass rounded-3xl p-6 sm:p-10 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Store Policies
        </p>
        <h1 className="font-display text-3xl font-bold text-alabaster">
          Terms of Service
        </h1>
        <p className="text-sm text-ash leading-relaxed">
          Placeholder text — edit before launch. By placing an order with Black Arena, you confirm that your delivery and contact details are accurate and agree to our Shipping and Refund policies.
        </p>
        <p className="text-sm text-ash leading-relaxed">
          All prices are listed in Ghana Cedis (GHS) and orders are confirmed directly with our team on WhatsApp.
        </p>
      </div>
    </div>
  );
}
