import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowRight, Plus } from "lucide-react";
import { getAdminSessionFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatGhs } from "@/lib/pricing";
import { AdminNav } from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect("/admin/login");
  }

  const [paidAgg, toShipCount, totalOrdersCount, lowStockVariants, recentOrders] =
    await Promise.all([
      prisma.order.aggregate({
        where: { status: { in: ["PAID", "SHIPPED", "DELIVERED"] } },
        _sum: { totalPesewas: true },
      }),
      prisma.order.count({ where: { status: "PAID" } }),
      prisma.order.count(),
      prisma.productVariant.findMany({
        where: {
          isActive: true,
          stock: { lte: 3 },
          product: { isArchived: false },
        },
        orderBy: { stock: "asc" },
        take: 8,
        include: { product: { select: { id: true, name: true } } },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
    ]);

  const totalRevenuePesewas = paidAgg._sum.totalPesewas ?? 0;

  return (
    <div className="min-h-dvh bg-transparent text-alabaster">
      <AdminNav />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">
              Store Operations
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              BlackArena Dashboard
            </h1>
          </div>

          <Link
            href="/admin/products/new"
            className="min-h-[44px] px-6 rounded-full liquid-btn-primary text-alabaster font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all duration-300"
          >
            <Plus className="w-4 h-4" /> Add New Product
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Verified Paid Revenue
            </p>
            <p className="text-2xl font-bold text-gold mt-2">
              {formatGhs(totalRevenuePesewas)}
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Paid — Ready to Ship
            </p>
            <p className="text-2xl font-bold text-emerald-400 mt-2">
              {toShipCount}
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Total Orders
            </p>
            <p className="text-2xl font-bold text-alabaster mt-2">
              {totalOrdersCount}
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Low / Zero Stock Variants
            </p>
            <p className="text-2xl font-bold text-amber-400 mt-2">
              {lowStockVariants.length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Orders */}
          <section className="lg:col-span-7 liquid-glass rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-borderline pb-3 mb-4">
              <h2 className="font-display text-base font-bold uppercase tracking-wider">
                Recent Guest Orders
              </h2>
              <Link
                href="/admin/orders"
                className="text-xs text-gold hover:underline inline-flex items-center gap-1"
              >
                Manage All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <p className="text-sm text-ash py-8 text-center">
                No guest orders placed yet.
              </p>
            ) : (
              <div className="divide-y divide-borderline text-sm">
                {recentOrders.map((o) => (
                  <div
                    key={o.id}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-gold">
                        {o.orderNumber}
                      </p>
                      <p className="text-alabaster font-medium">
                        {o.customerName} &bull;{" "}
                        <span className="text-xs text-ash">{o.deliveryCity}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {formatGhs(o.totalPesewas)}
                      </p>
                      <span className="text-[11px] uppercase tracking-wider text-ash">
                        {o.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Low Stock Alerts */}
          <section className="lg:col-span-5 liquid-glass rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-borderline pb-3 mb-4">
              <h2 className="font-display text-base font-bold uppercase tracking-wider inline-flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> Low / Out of Stock
              </h2>
              <Link
                href="/admin/products"
                className="text-xs text-gold hover:underline"
              >
                Catalog
              </Link>
            </div>

            {lowStockVariants.length === 0 ? (
              <p className="text-sm text-ash py-8 text-center">
                All active variants are well stocked.
              </p>
            ) : (
              <div className="divide-y divide-borderline text-sm">
                {lowStockVariants.map((v) => (
                  <div
                    key={v.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${v.product.id}`}
                        className="font-medium text-alabaster hover:text-gold truncate block"
                      >
                        {v.product.name}
                      </Link>
                      <p className="text-xs text-ash">
                        {v.size} &bull; {v.design} ({v.sku})
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-xs font-bold border shrink-0 ${
                        v.stock === 0
                          ? "border-red-500/40 bg-red-500/10 text-red-400"
                          : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {v.stock} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

