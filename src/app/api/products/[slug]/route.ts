import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/api-response";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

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
    return jsonError("NOT_FOUND", "Product not found.", 404);
  }

  return NextResponse.json({
    data: {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      basePricePesewas: product.basePricePesewas,
      isFeatured: product.isFeatured,
      isNewArrival: product.isNewArrival,
      images: product.images,
      variants: product.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        size: v.size,
        design: v.design,
        colorHex: v.colorHex,
        pricePesewas: v.pricePesewas,
        stock: v.stock,
        imageUrl: v.imageUrl,
      })),
    },
  });
}

