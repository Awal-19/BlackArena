import React from "react";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Edit3, Plus, Upload } from "lucide-react";
import { getAdminSessionFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatGhs } from "@/lib/pricing";
import { AdminNav } from "@/components/admin/AdminNav";
import { DeleteProductButton } from "@/components/admin/DeleteProductButton";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect("/admin/login");
  }

  const products = await prisma.product.findMany({
    orderBy: [{ isArchived: "asc" }, { createdAt: "desc" }],
    include: {
      variants: { where: { isActive: true } },
    },
  });

  return (
    <div className="min-h-dvh bg-transparent text-alabaster">
      <AdminNav />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">
              Catalog &amp; Inventory
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              Products ({products.length})
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/products/import"
              className="min-h-[44px] px-4 bg-graphite border border-borderline text-alabaster font-semibold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 hover:border-gold"
            >
              <Upload className="w-4 h-4 text-gold" /> Import Files
            </Link>
            <Link
              href="/admin/products/new"
              className="min-h-[44px] px-5 bg-gold text-alabaster font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 hover:bg-gold-light"
            >
              <Plus className="w-4 h-4" /> Add Product
            </Link>
          </div>
        </div>

        {/* Mobile Stacked Product Cards */}
        <div className="md:hidden space-y-3">
          {products.map((p) => {
            const imgs = Array.isArray(p.images)
              ? (p.images as Array<{ url?: string }>)
              : [];
            const thumb = imgs[0]?.url || "";
            const hasUnlimited = p.variants.some((v) => v.stock === null);
            const totalStock = hasUnlimited
              ? null
              : p.variants.reduce((s, v) => s + (v.stock ?? 0), 0);

            return (
              <div
                key={p.id}
                className="bg-charcoal border border-borderline p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="relative w-14 h-16 bg-graphite border border-borderline shrink-0 overflow-hidden p-1">
                    {thumb && (
                      <Image
                        src={thumb}
                        alt={p.name}
                        fill
                        sizes="56px"
                        className="object-contain"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-alabaster truncate">
                        {p.name}
                      </p>
                      {p.isArchived ? (
                        <span className="px-2 py-0.5 bg-graphite border border-borderline text-[10px] text-ash shrink-0">
                          Archived
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-emerald-500/15 border border-emerald-500/30 text-[10px] text-emerald-400 shrink-0">
                          Live
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-ash truncate mt-0.5">
                      /{p.slug} &bull; <span className="uppercase">{p.category}</span>
                    </p>
                    <p className="text-sm font-semibold text-gold mt-1">
                      {formatGhs(p.basePricePesewas)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-borderline pt-2.5">
                  <span className="text-alabaster font-medium">
                    {p.variants.length} variants
                  </span>
                  <span
                    className={
                      totalStock === 0
                        ? "text-red-400 font-semibold"
                        : "text-emerald-400"
                    }
                  >
                    {totalStock === null
                      ? "Unlimited stock"
                      : `${totalStock} in stock`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/admin/products/${p.id}`}
                    className="min-h-[44px] px-3 bg-graphite border border-borderline text-xs font-semibold text-alabaster hover:border-gold inline-flex items-center justify-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </Link>
                  <div className="flex [&>*]:w-full [&>*]:min-h-[44px] [&>*]:justify-center">
                    <DeleteProductButton
                      productId={p.id}
                      productName={p.name}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block bg-charcoal border border-borderline overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-borderline text-xs uppercase tracking-wider text-ash">
                <th className="p-4">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Base Price</th>
                <th className="p-4">Variants / Stock</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline">
              {products.map((p) => {
                const imgs = Array.isArray(p.images)
                  ? (p.images as Array<{ url?: string }>)
                  : [];
                const thumb = imgs[0]?.url || "";
                const hasUnlimited = p.variants.some((v) => v.stock === null);
                const totalStock = hasUnlimited
                  ? null
                  : p.variants.reduce((s, v) => s + (v.stock ?? 0), 0);

                return (
                  <tr key={p.id} className="hover:bg-graphite/40">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-14 bg-graphite border border-borderline shrink-0 overflow-hidden">
                          {thumb && (
                            <Image
                              src={thumb}
                              alt={p.name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-alabaster">{p.name}</p>
                          <p className="text-xs font-mono text-ash">/{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 uppercase text-xs text-ash">
                      {p.category}
                    </td>
                    <td className="p-4 font-semibold">
                      {formatGhs(p.basePricePesewas)}
                    </td>
                    <td className="p-4 text-xs">
                      <span className="text-alabaster font-semibold">
                        {p.variants.length} variants
                      </span>{" "}
                      &bull;{" "}
                      <span
                        className={
                          totalStock === 0
                            ? "text-red-400 font-semibold"
                            : "text-emerald-400"
                        }
                      >
                        {totalStock === null
                          ? "Unlimited stock"
                          : `${totalStock} in stock`}
                      </span>
                    </td>
                    <td className="p-4 text-xs">
                      {p.isArchived ? (
                        <span className="px-2 py-0.5 bg-graphite border border-borderline text-ash">
                          Archived
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                          Live
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="min-h-[36px] px-3 bg-graphite border border-borderline text-xs text-alabaster hover:border-gold inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </Link>
                        <DeleteProductButton
                          productId={p.id}
                          productName={p.name}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

