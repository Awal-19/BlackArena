"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingCart,
  Tag,
  X,
} from "lucide-react";

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const links = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
    { href: "/admin/discounts", label: "Discounts", icon: Tag },
  ];

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <header className="bg-obsidian/80 md:bg-obsidian/60 md:backdrop-blur-2xl border-b border-white/15 shadow-[inset_0_-1px_0_0_rgba(255,255,255,0.08)] sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <Link
            href="/admin"
            prefetch={true}
            className="inline-flex items-center gap-2 font-display text-sm sm:text-lg font-bold tracking-[0.12em] sm:tracking-[0.15em] text-alabaster shrink-0"
          >
            <Image
              src="/logo.jpg"
              alt="BlackArena logo"
              width={28}
              height={28}
              className="w-7 h-7 rounded-full object-cover border border-gold/30"
            />
            <span>
              BLACK<span className="text-gold">ARENA</span>{" "}
              <span className="text-[10px] px-1.5 py-0.5 bg-graphite border border-borderline text-gold uppercase ml-0.5">
                Admin
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Admin navigation"
            className="hidden md:flex items-center gap-1 lg:gap-2"
          >
            {links.map((l) => {
              const Icon = l.icon;
              const active = isActive(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  prefetch={true}
                  className={`min-h-[38px] px-3 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 border transition-colors ${
                    active
                      ? "border-gold bg-graphite text-gold"
                      : "border-transparent text-ash hover:text-alabaster"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{l.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="min-h-[38px] px-3 text-xs text-ash hover:text-alabaster inline-flex items-center gap-1"
          >
            <span>Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[38px] px-3 bg-graphite border border-borderline text-xs font-medium text-alabaster hover:border-red-400 hover:text-red-300 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle admin menu"
          aria-expanded={menuOpen}
          className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center border border-borderline bg-charcoal text-alabaster"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Always-Visible 4-Tab Bar (Zero Horizontal Scrolling) */}
      <nav
        aria-label="Mobile admin sections"
        className="md:hidden grid grid-cols-4 border-t border-white/10 bg-obsidian/90"
      >
        {links.map((l) => {
          const Icon = l.icon;
          const active = isActive(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              prefetch={true}
              onClick={() => setMenuOpen(false)}
              className={`min-h-[48px] py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold uppercase tracking-wide border-b-2 transition-colors ${
                active
                  ? "border-gold text-gold bg-graphite/60"
                  : "border-transparent text-ash hover:text-alabaster"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">{l.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Collapsible Drawer for Storefront & Sign Out */}
      {menuOpen && (
        <div className="md:hidden border-t border-borderline bg-charcoal px-4 py-3 space-y-2">
          <Link
            href="/"
            target="_blank"
            onClick={() => setMenuOpen(false)}
            className="w-full min-h-[44px] px-3 border border-borderline bg-obsidian text-xs font-semibold uppercase tracking-wider text-alabaster flex items-center justify-between"
          >
            <span>View Storefront</span>
            <ExternalLink className="w-4 h-4 text-gold" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              handleLogout();
            }}
            className="w-full min-h-[44px] px-3 border border-red-500/40 bg-red-500/10 text-xs font-semibold uppercase tracking-wider text-red-300 flex items-center justify-between cursor-pointer"
          >
            <span>Sign Out</span>
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      )}
    </header>
  );
}
