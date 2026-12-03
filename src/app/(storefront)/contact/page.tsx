import React from "react";
import type { Metadata } from "next";
import { Clock, Instagram, Mail, MapPin, MessageCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact & Customer Support",
  description:
    "Reach BlackArena Ghana on WhatsApp, Instagram, or email for sizing advice, delivery updates, and order enquiries.",
};

export default function ContactPage() {
  const whatsappNumber =
    process.env.NEXT_PUBLIC_BRAND_WHATSAPP || "233203147215";
  const instagramUrl =
    process.env.NEXT_PUBLIC_BRAND_INSTAGRAM ||
    "https://www.instagram.com/blackarena0?cnvx=MTM0c202MDBsejdiag%3D%3D&utm_source=qr";
  const brandEmail =
    process.env.NEXT_PUBLIC_BRAND_EMAIL || "offsetarabien@gmail.com";

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-12">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Direct Concierge
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-alabaster mt-1">
          Contact BlackArena
        </h1>
        <p className="text-sm sm:text-base text-ash mt-2 max-w-xl">
          Have a question about sizing, dispatch riders in Accra, or regional delivery across Ghana? Reach us directly on WhatsApp or Instagram.
        </p>
      </div>

      {/* Primary Contact Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <a
          href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi BlackArena, I have an enquiry.")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-charcoal border border-borderline hover:border-gold p-6 flex flex-col justify-between transition-colors"
        >
          <div>
            <MessageCircle className="w-7 h-7 text-gold mb-4" />
            <h2 className="font-display text-lg font-bold text-alabaster">
              WhatsApp &amp; Phone
            </h2>
            <p className="text-xs text-ash mt-1 leading-relaxed">
              Call or WhatsApp <strong className="text-alabaster">0203147215</strong> for order tracking, rider updates, and sizing questions.
            </p>
          </div>
          <span className="mt-6 text-xs font-bold uppercase tracking-wider text-gold">
            Start WhatsApp Chat &rarr;
          </span>
        </a>

        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-charcoal border border-borderline hover:border-gold p-6 flex flex-col justify-between transition-colors"
        >
          <div>
            <Instagram className="w-7 h-7 text-gold mb-4" />
            <h2 className="font-display text-lg font-bold text-alabaster">
              Instagram
            </h2>
            <p className="text-xs text-ash mt-1 leading-relaxed">
              Follow @blackarena0 for upcoming drop dates, lookbooks, and restock alerts.
            </p>
          </div>
          <span className="mt-6 text-xs font-bold uppercase tracking-wider text-gold">
            Open Instagram &rarr;
          </span>
        </a>

        <a
          href={`mailto:${brandEmail}`}
          className="bg-charcoal border border-borderline hover:border-gold p-6 flex flex-col justify-between transition-colors"
        >
          <div>
            <Mail className="w-7 h-7 text-gold mb-4" />
            <h2 className="font-display text-lg font-bold text-alabaster">
              Email Support
            </h2>
            <p className="text-xs text-ash mt-1 leading-relaxed">
              For press, collaborations, bulk enquiries, and order receipts.
            </p>
          </div>
          <span className="mt-6 text-xs font-bold uppercase tracking-wider text-gold">
            {brandEmail}
          </span>
        </a>
      </div>

      {/* Dispatch & FAQ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-charcoal border border-borderline p-6 sm:p-8">
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-alabaster">
            Studio &amp; Dispatch Hours
          </h2>
          <div className="flex items-start gap-3 text-sm text-ash">
            <MapPin className="w-5 h-5 text-gold shrink-0 mt-0.5" />
            <span>Accra, Greater Accra Region, Ghana</span>
          </div>
          <div className="flex items-start gap-3 text-sm text-ash">
            <Clock className="w-5 h-5 text-gold shrink-0 mt-0.5" />
            <span>Monday – Saturday: 9:00 AM – 6:30 PM GMT</span>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-alabaster">
            Delivery &amp; Exchanges
          </h2>
          <p className="text-xs text-ash leading-relaxed">
            <strong className="text-alabaster">Greater Accra (GHS 35):</strong> Delivered within 24–48 hours via dedicated dispatch rider.
          </p>
          <p className="text-xs text-ash leading-relaxed">
            <strong className="text-alabaster">All Other 15 Regions (GHS 60):</strong> Dispatched within 2–4 business days via tracked intercity courier/VIP parcel service.
          </p>
          <p className="text-xs text-ash leading-relaxed">
            <strong className="text-alabaster">Size Exchanges:</strong> Unworn items with intact tags can be exchanged within 7 days of delivery (subject to stock availability).
          </p>
        </div>
      </div>
    </div>
  );
}

