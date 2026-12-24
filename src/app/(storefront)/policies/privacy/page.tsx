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
          Black Arena does not collect payment card numbers, MoMo PINs, or checkout addresses on this website.
        </p>
        <p className="text-sm text-ash leading-relaxed">
          Orders are placed directly through WhatsApp, where you confirm your delivery details and payment arrangement with our team. Your local order list is stored only in your browser&apos;s localStorage.
        </p>
      </div>
    </div>
  );
}
