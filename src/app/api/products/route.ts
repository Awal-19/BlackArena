import { NextRequest, NextResponse } from "next/server";
import { CategorySlug, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";

const VALID_CATEGORIES = new Set<string>(CATEGORIES.map((c) => c.slug));

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const q = searchParams.get("q")?.trim() ?? "";
  const categoryParam = searchParams.get("category")?.trim() ?? "";
  const minPriceGhs = Number(searchParams.get("minPriceGhs") ?? "");
  const maxPriceGhs = Number(searchParams.get("maxPriceGhs") ?? "");
  const featured = searchParams.get("featured") === "true";
  const newArrivals = searchParams.get("newArrivals") === "true";
  const sort = searchParams.get("sort") ?? "newest";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.min(
    48,
    Math.max(1, Number.parseInt(searchParams.get("limit") ?? "12", 10) || 12)
  );

  const where: Prisma.ProductWhereInput = {
    isArchived: false,
  };

  if (categoryParam && VALID_CATEGORIES.has(categoryParam)) {
    where.category = categoryParam as CategorySlug;
  }

  if (featured) {
    where.isFeatured = true;
  }

  if (newArrivals) {
    where.isNewArrival = true;
  }

  if (Number.isFinite(minPriceGhs) && minPriceGhs > 0) {
    where.basePricePesewas = {
      ...(where.basePricePesewas as Prisma.IntFilter),
      gte: Math.round(minPriceGhs * 100),
    };
  }

  if (Number.isFinite(maxPriceGhs) && maxPriceGhs > 0) {
    where.basePricePesewas = {
      ...(where.basePricePesewas as Prisma.IntFilter),
      lte: Math.round(maxPriceGhs * 100),
    };
  }

  if (q.length > 0) {
    where.OR = [
      { name: { contains: q } },
      { description: { contains: q } },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price_asc"
      ? { basePricePesewas: "asc" }
      : sort === "price_desc"
        ? { basePricePesewas: "desc" }
        : { createdAt: "desc" };

  const [totalItems, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        variants: {
          where: { isActive: true },
          select: {
            id: true,
            size: true,
            design: true,
            colorHex: true,
            pricePesewas: true,
            stock: true,
          },
        },
      },
    }),
  ]);

  const data = products.map((p) => {
    const hasUnlimited = p.variants.some((v) => v.stock === null);
    const totalStock = hasUnlimited
      ? null
      : p.variants.reduce((acc, v) => acc + (v.stock ?? 0), 0);
    const availableSizes = Array.from(
      new Set(
        p.variants
          .filter((v) => v.stock === null || v.stock > 0)
          .map((v) => v.size)
      )
    );
    const designMap = new Map<string, string | null>();
    for (const v of p.variants) {
      if (!designMap.has(v.design)) {
        designMap.set(v.design, v.colorHex);
      }
    }

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      category: p.category,
      basePricePesewas: p.basePricePesewas,
      isFeatured: p.isFeatured,
      isNewArrival: p.isNewArrival,
      images: p.images,
      totalStock,
      availableSizes,
      availableDesigns: Array.from(designMap.entries()).map(
        ([design, colorHex]) => ({ design, colorHex })
      ),
    };
  });

  return NextResponse.json({
    data,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  });
}

