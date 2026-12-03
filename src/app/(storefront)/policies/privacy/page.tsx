import React from "react";

export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="liquid-glass rounded-3xl p-6 sm:p-10 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Store Policies
        </p>
        <h1 className="font-display text-3xl font-bold text-alabaster">
          Privacy Policy
        </h1>
        <p className="text-sm text-ash leading-relaxed">
          Black Arena collects only the personal information required to fulfill your order: your <strong>name</strong>, <strong>phone number</strong>, <strong>delivery address</strong>, and <strong>email address</strong>.
        </p>
        <p className="text-sm text-ash leading-relaxed">
          We use your email to send order receipts and initialize Paystack payments, your phone number so our courier can reach you on delivery, and your address to deliver your items. Optional &ldquo;Remember my details&rdquo; information is stored only in your browser&apos;s localStorage. Payment card numbers, CVVs, and MoMo PINs are never collected or stored on our servers.
        </p>
      </div>
    </div>
  );
}
