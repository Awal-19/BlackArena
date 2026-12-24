"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LayoutDashboard, LogOut, Package, ShoppingCart, Tag } from "lucide-react";

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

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

  return (
    <header className="bg-obsidian/60 backdrop-blur-2xl border-b border-white/15 shadow-[inset_0_-1px_0_0_rgba(255,255,255,0.08)] sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-bold tracking-[0.15em] text-alabaster"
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
              <span className="text-[10px] px-1.5 py-0.5 bg-graphite border border-borderline text-gold uppercase ml-1">
                Admin
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            {links.map((l) => {
              const Icon = l.icon;
              const active =
                l.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`min-h-[38px] px-3 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 border transition-colors ${
                    active
                      ? "border-gold bg-graphite text-gold"
                      : "border-transparent text-ash hover:text-alabaster"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{l.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="min-h-[38px] px-3 text-xs text-ash hover:text-alabaster inline-flex items-center gap-1"
          >
            <span className="hidden sm:inline">Storefront</span>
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
      </div>
    </header>
  );
}

