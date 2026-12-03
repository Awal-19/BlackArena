import React from "react";
import { notFound, redirect } from "next/navigation";
import { getAdminSessionFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import {
  type EditableImage,
  ProductFormEditor,
} from "@/components/admin/ProductFormEditor";
import type { ProductSizeKey } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      variants: {
        orderBy: [{ design: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!product) {
    notFound();
  }

  const images: EditableImage[] = Array.isArray(product.images)
    ? (product.images as unknown as EditableImage[])
    : [];

  return (
    <div className="min-h-dvh bg-transparent text-alabaster">
      <AdminNav />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">
            Edit Catalog Item
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            {product.name}
          </h1>
        </div>

        <ProductFormEditor
          mode="edit"
          initial={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            description: product.description,
            category: product.category,
            basePriceGhs: (product.basePricePesewas / 100).toFixed(2),
            isFeatured: product.isFeatured,
            isNewArrival: product.isNewArrival,
            isArchived: product.isArchived,
            images,
            variants: product.variants.map((v) => ({
              id: v.id,
              sku: v.sku,
              size: v.size as ProductSizeKey,
              design: v.design,
              colorHex: v.colorHex || "#0A0A0A",
              priceGhs: (v.pricePesewas / 100).toFixed(2),
              stock: v.stock,
              isActive: v.isActive,
            })),
          }}
        />
      </main>
    </div>
  );
}
