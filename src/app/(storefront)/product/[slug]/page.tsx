import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatGhs } from "@/lib/pricing";
import {
  ProductDetailClient,
  type ProductImageView,
} from "@/components/product/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
  });

  if (!product || product.isArchived) {
    return { title: "Product Not Found" };
  }

  const images = Array.isArray(product.images)
    ? (product.images as unknown as ProductImageView[])
    : [];
  const ogImage = images[0]?.url;

  return {
    title: `${product.name} (${formatGhs(product.basePricePesewas)})`,
    description: product.description.slice(0, 160),
    openGraph: {
      title: `${product.name} — ${formatGhs(product.basePricePesewas)} | BLACKARENA`,
      description: product.description.slice(0, 160),
      images: ogImage ? [{ url: ogImage, alt: product.name }] : [],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      variants: {
        where: { isActive: true },
        orderBy: [{ design: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!product || product.isArchived) {
    notFound();
  }

  const images: ProductImageView[] = Array.isArray(product.images)
    ? (product.images as unknown as ProductImageView[])
    : [];
  const inStock = product.variants.some((v) => v.stock === null || v.stock > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: images.map((i) => i.url),
    brand: {
      "@type": "Brand",
      name: "BlackArena",
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "GHS",
      price: (product.basePricePesewas / 100).toFixed(2),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          category: product.category,
          basePricePesewas: product.basePricePesewas,
          images,
          variants: product.variants,
        }}
      />
    </>
  );
}
