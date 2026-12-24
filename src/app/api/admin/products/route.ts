import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { adminProductSchema } from "@/lib/validations";
import { jsonError, zodValidationError } from "@/lib/api-response";

export async function GET(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const products = await prisma.product.findMany({
    orderBy: [{ isArchived: "asc" }, { createdAt: "desc" }],
    include: {
      variants: {
        orderBy: [{ design: "asc" }, { size: "asc" }],
      },
      _count: {
        select: { orderItems: true },
      },
    },
  });

  return NextResponse.json({ data: products });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const body = await request.json().catch(() => null);
  const parsed = adminProductSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  const data = parsed.data;

  // Check duplicate slug or SKUs upfront for clean user-facing error messages
  const existingSlug = await prisma.product.findUnique({
    where: { slug: data.slug },
    select: { id: true },
  });
  if (existingSlug) {
    return jsonError(
      "DUPLICATE_SLUG",
      `A product with slug "${data.slug}" already exists.`,
      409
    );
  }

  const skus = data.variants.map((v) => v.sku);
  if (new Set(skus).size !== skus.length) {
    return jsonError(
      "DUPLICATE_SKU",
      "Each variant in the product must have a unique SKU.",
      400
    );
  }

  const existingSkus = await prisma.productVariant.findMany({
    where: { sku: { in: skus } },
    select: { sku: true },
  });
  if (existingSkus.length > 0) {
    return jsonError(
      "DUPLICATE_SKU",
      `SKU already in use: ${existingSkus.map((s) => s.sku).join(", ")}`,
      409
    );
  }

  try {
    const product = await prisma.product.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        category: data.category,
        basePricePesewas: data.basePricePesewas,
        isFeatured: data.isFeatured,
        isNewArrival: data.isNewArrival,
        isArchived: data.isArchived,
        images: data.images,
        variants: {
          create: data.variants.map((v) => ({
            sku: v.sku,
            size: v.size,
            design: v.design,
            colorHex: v.colorHex ?? null,
            pricePesewas: v.pricePesewas,
            stock: v.stock,
            imageUrl: v.imageUrl ?? null,
            isActive: v.isActive,
          })),
        },
      },
      include: { variants: true },
    });

    return NextResponse.json({ data: product }, { status: 201 });
  } catch (err) {
    return jsonError(
      "CREATE_FAILED",
      err instanceof Error
        ? err.message
        : "Could not create product. Ensure size + design combinations are unique.",
      400
    );
  }
}

