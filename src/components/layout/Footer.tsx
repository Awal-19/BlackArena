import React from "react";
import Link from "next/link";
import Image from "next/image";
import { CATEGORIES } from "@/lib/constants";

export function Footer() {
  const whatsappNumber =
    process.env.NEXT_PUBLIC_BRAND_WHATSAPP || "233203147215";
  const instagramUrl =
    process.env.NEXT_PUBLIC_BRAND_INSTAGRAM ||
    "https://www.instagram.com/blackarena0?cnvx=MTM0c202MDBsejdiag%3D%3D&utm_source=qr";

  return (
    <footer className="bg-charcoal border-t border-borderline mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-[0.18em] text-alabaster"
            >
              <Image
                src="/logo.jpg"
                alt="BlackArena logo"
                width={40}
                height={40}
                className="w-10 h-10 rounded-full object-cover border border-gold/30"
              />
              <span>
                BLACK<span className="text-crimson-light">ARENA</span>
              </span>
            </Link>
            <p className="text-sm text-ash leading-relaxed">
              Minimalist luxury streetwear engineered in Accra, Ghana. Heavyweight silhouettes crafted in Black, Ice White, and Red.
            </p>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-gold mb-4">
              Collection
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/shop"
                  className="text-ash hover:text-alabaster transition-colors"
                >
                  Shop All
                </Link>
              </li>
              {CATEGORIES.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/shop?category=${c.slug}`}
                    className="text-ash hover:text-alabaster transition-colors"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Information */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-gold mb-4">
              Brand &amp; Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/about"
                  className="text-ash hover:text-alabaster transition-colors"
                >
                  About BlackArena
                </Link>
              </li>
              <li>
                <Link
                  href="/about#size-guide"
                  className="text-ash hover:text-alabaster transition-colors"
                >
                  Size &amp; Fit Guide
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-ash hover:text-alabaster transition-colors"
                >
                  Contact &amp; Delivery Info
                </Link>
              </li>
            </ul>
          </div>

          {/* Direct Channels */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-gold mb-4">
              Connect Directly
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-alabaster hover:text-gold transition-colors inline-flex items-center gap-2"
                >
                  WhatsApp Concierge &rarr;
                </a>
              </li>
              <li>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-alabaster hover:text-gold transition-colors inline-flex items-center gap-2"
                >
                  Instagram (@blackarena0) &rarr;
                </a>
              </li>
              <li className="text-xs text-ash pt-2">
                Tel / WhatsApp: 0203147215
                <br />
                Email: offsetarabien@gmail.com
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="mt-12 pt-8 border-t border-borderline flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ash">
          <p>&copy; {new Date().getFullYear()} BlackArena Ghana. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="px-2.5 py-1 bg-graphite border border-borderline text-alabaster/90">
              MTN MoMo
            </span>
            <span className="px-2.5 py-1 bg-graphite border border-borderline text-alabaster/90">
              Telecel Cash
            </span>
            <span className="px-2.5 py-1 bg-graphite border border-borderline text-alabaster/90">
              AT Money
            </span>
            <span className="px-2.5 py-1 bg-graphite border border-borderline text-alabaster/90">
              Visa / Mastercard
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

