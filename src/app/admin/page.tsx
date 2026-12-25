import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowRight, Plus, TrendingUp } from "lucide-react";
import { getAdminSessionFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatGhs } from "@/lib/pricing";
import { getSalesOverviewStats } from "@/lib/sales";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminSalesReportsClient } from "@/components/admin/AdminSalesReportsClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect("/admin/login");
  }

  const [salesStats, lowStockVariants, recentOrders] = await Promise.all([
    getSalesOverviewStats(),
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

  return (
    <div className="min-h-dvh bg-transparent text-alabaster">
      <AdminNav />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">
              Sales &amp; Store Operations
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              BlackArena Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/orders"
              className="min-h-[44px] px-5 rounded-full border border-borderline bg-charcoal text-alabaster font-semibold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 hover:border-gold transition-colors"
            >
              Manage Orders
            </Link>
            <Link
              href="/admin/products/new"
              className="min-h-[44px] px-6 rounded-full liquid-btn-primary text-alabaster font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all duration-300"
            >
              <Plus className="w-4 h-4" /> Add New Product
            </Link>
          </div>
        </div>

        {/* Sales Overview KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Today&apos;s Confirmed Revenue
            </p>
            <p className="text-2xl font-bold text-emerald-400 mt-2">
              {formatGhs(salesStats.todayConfirmedRevenuePesewas)}
            </p>
            <p className="text-[11px] text-ash mt-1">
              Verified MoMo payments confirmed today
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Total Confirmed Revenue
            </p>
            <p className="text-2xl font-bold text-gold mt-2">
              {formatGhs(salesStats.totalConfirmedRevenuePesewas)}
            </p>
            <p className="text-[11px] text-ash mt-1">
              Excludes Pending, Awaiting Payment &amp; Cancelled
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Paid Orders
            </p>
            <p className="text-2xl font-bold text-emerald-400 mt-2">
              {salesStats.paidOrdersCount}
            </p>
            <p className="text-[11px] text-ash mt-1">
              Total verified paid orders
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Pending / Awaiting Payment
            </p>
            <p className="text-2xl font-bold text-amber-400 mt-2">
              {salesStats.pendingPaymentOrdersCount}
            </p>
            <p className="text-[11px] text-ash mt-1">
              Not counted in revenue until verified
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Completed Orders
            </p>
            <p className="text-2xl font-bold text-alabaster mt-2">
              {salesStats.completedOrdersCount}
            </p>
            <p className="text-[11px] text-ash mt-1">
              Processing: {salesStats.processingOrdersCount}
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-xs uppercase tracking-wider text-ash">
              Cancelled Orders
            </p>
            <p className="text-2xl font-bold text-red-400 mt-2">
              {salesStats.cancelledOrdersCount}
            </p>
            <p className="text-[11px] text-ash mt-1">
              Total orders: {salesStats.totalOrdersCount}
            </p>
          </div>
        </div>

        {/* Sales Reports & Best-Selling Products */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <AdminSalesReportsClient
              dailySales={salesStats.dailySales}
              weeklySales={salesStats.weeklySales}
              monthlySales={salesStats.monthlySales}
            />
          </div>

          <section className="lg:col-span-5 liquid-glass rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-borderline pb-3 mb-4">
              <h2 className="font-display text-base font-bold uppercase tracking-wider inline-flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-gold" />
                Best-Selling Products
              </h2>
            </div>

            {salesStats.bestSellingProducts.length === 0 ? (
              <p className="text-sm text-ash py-8 text-center">
                No verified paid product sales yet.
              </p>
            ) : (
              <div className="divide-y divide-borderline text-sm">
                {salesStats.bestSellingProducts.map((p, idx) => (
                  <div
                    key={p.productId}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-alabaster truncate">
                        {idx + 1}. {p.productName}
                      </p>
                      <p className="text-xs text-ash">
                        {p.unitsSold} {p.unitsSold === 1 ? "unit" : "units"} sold
                      </p>
                    </div>
                    <p className="font-semibold text-gold shrink-0">
                      {formatGhs(p.revenuePesewas)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Orders */}
          <section className="lg:col-span-7 liquid-glass rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-borderline pb-3 mb-4">
              <h2 className="font-display text-base font-bold uppercase tracking-wider">
                Recent Orders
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
                No orders placed yet.
              </p>
            ) : (
              <div className="divide-y divide-borderline text-sm">
                {recentOrders.map((o) => (
                  <div
                    key={o.id}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold text-gold">
                        {o.orderNumber}
                      </p>
                      <p className="text-alabaster font-medium truncate">
                        {o.customerName} &bull;{" "}
                        <span className="text-xs text-ash">{o.customerPhone}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-semibold">
                        {formatGhs(o.totalPesewas)}
                      </p>
                      <span className="text-[11px] uppercase tracking-wider text-ash">
                        {o.status.replace(/_/g, " ")}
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
