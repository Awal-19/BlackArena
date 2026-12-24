import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, PRODUCTS } from "@/data/products";
import { formatGhs } from "@/lib/pricing";
import {
  ProductDetailClient,
  type ProductImageView,
} from "@/components/product/ProductDetailClient";

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    return { title: "Product Not Found" };
  }

  const images: ProductImageView[] = product.images;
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
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const images: ProductImageView[] = product.images;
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
      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="h-96 bg-charcoal border border-borderline animate-pulse" />
          </div>
        }
      >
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
      </Suspense>
    </>
  );
}
