"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { CATEGORIES } from "@/lib/constants";

export function Navbar() {
  const pathname = usePathname();
  const { totalQuantity, hydrated, openDrawer } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Top Announcement Bar */}
      <div className="bg-gold text-alabaster text-[11px] sm:text-xs font-semibold tracking-widest uppercase py-2 px-4 text-center">
        Nationwide Ghana Delivery &bull; Guest Checkout via MoMo or Card
      </div>

      {/* Sticky Header */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 border-b ${
          scrolled
            ? "bg-obsidian/75 backdrop-blur-2xl border-white/20 shadow-[0_12px_40px_-10px_rgba(0,0,0,0.75),inset_0_-1px_0_0_rgba(255,255,255,0.12)]"
            : "bg-obsidian/45 backdrop-blur-lg border-white/15 shadow-[inset_0_-1px_0_0_rgba(255,255,255,0.08)]"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Mobile Menu Trigger */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center text-alabaster hover:text-gold transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>

          {/* Brand Wordmark */}
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-display text-xl sm:text-2xl font-bold tracking-[0.18em] text-alabaster hover:text-gold transition-colors"
          >
            <Image
              src="/logo.jpg"
              alt="BlackArena logo"
              width={36}
              height={36}
              priority
              className="w-9 h-9 rounded-full object-cover border border-gold/30"
            />
            <span>
              BLACK<span className="text-crimson-light">ARENA</span>
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
          >
            <Link
              href="/shop"
              className={`transition-colors hover:text-gold py-2 ${
                pathname === "/shop" ? "text-gold" : "text-alabaster"
              }`}
            >
              Shop All
            </Link>
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/shop?category=${cat.slug}`}
                className="text-ash hover:text-alabaster transition-colors py-2"
              >
                {cat.shortName}
              </Link>
            ))}
            <Link
              href="/about"
              className={`transition-colors hover:text-gold py-2 ${
                pathname === "/about" ? "text-gold" : "text-ash"
              }`}
            >
              About
            </Link>
            <Link
              href="/contact"
              className={`transition-colors hover:text-gold py-2 ${
                pathname === "/contact" ? "text-gold" : "text-ash"
              }`}
            >
              Contact
            </Link>
          </nav>

          {/* Right Actions: Search + Bag */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/shop"
              aria-label="Search products"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-alabaster hover:text-gold transition-colors"
            >
              <Search className="w-5 h-5" />
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping bag${hydrated ? `, ${totalQuantity} items` : ""}`}
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-alabaster hover:text-gold transition-colors"
            >
              <ShoppingBag className="w-5 h-5" />
              {hydrated && totalQuantity > 0 && (
                <span
                  aria-live="polite"
                  className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gold text-alabaster text-[11px] font-bold flex items-center justify-center"
                >
                  {totalQuantity}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-charcoal border-r border-borderline h-full flex flex-col justify-between p-6 z-10">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-borderline">
                <span className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-[0.18em]">
                  <Image
                    src="/logo.jpg"
                    alt="BlackArena logo"
                    width={32}
                    height={32}
                    className="w-8 h-8 rounded-full object-cover border border-gold/30"
                  />
                  <span>
                    BLACK<span className="text-gold">ARENA</span>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-ash hover:text-alabaster"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <nav className="mt-6 flex flex-col space-y-1">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] flex items-center text-base font-medium text-alabaster hover:text-gold"
                >
                  Home
                </Link>
                <Link
                  href="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] flex items-center text-base font-semibold text-gold"
                >
                  Shop All Pieces
                </Link>

                <div className="pt-3 pb-1 text-xs uppercase tracking-widest text-ash">
                  Categories
                </div>
                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/shop?category=${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] flex items-center pl-2 text-sm text-alabaster/90 hover:text-gold"
                  >
                    {cat.name}
                  </Link>
                ))}

                <div className="pt-4 border-t border-borderline mt-4 space-y-1">
                  <Link
                    href="/about"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] flex items-center text-base text-alabaster hover:text-gold"
                  >
                    About &amp; Size Guide
                  </Link>
                  <Link
                    href="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] flex items-center text-base text-alabaster hover:text-gold"
                  >
                    Contact &amp; Support
                  </Link>
                  <Link
                    href="/cart"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] flex items-center text-base text-alabaster hover:text-gold"
                  >
                    Shopping Bag ({hydrated ? totalQuantity : 0})
                  </Link>
                </div>
              </nav>
            </div>

            <div className="pt-6 border-t border-borderline text-xs text-ash">
              <p>Accra, Ghana &bull; Prices in GHS</p>
              <p className="mt-1">MTN MoMo &bull; Telecel Cash &bull; AT Money &bull; Card</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

