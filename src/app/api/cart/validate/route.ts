import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { cartValidateSchema } from "@/lib/validations";
import { jsonError, zodValidationError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `cart-validate:${ip}`,
    limit: 40,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return jsonError(
      "RATE_LIMITED",
      "Too many requests. Please wait a moment.",
      429
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = cartValidateSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  if (parsed.data.items.length === 0) {
    return NextResponse.json({
      items: [],
      subtotalPesewas: 0,
      hasAdjustments: false,
    });
  }

  const variantIds = Array.from(
    new Set(parsed.data.items.map((i) => i.variantId))
  );

  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          images: true,
          isArchived: true,
        },
      },
    },
  });

  const variantMap = new Map(variants.map((v) => [v.id, v]));
  let subtotalPesewas = 0;
  let hasAdjustments = false;

  const validatedItems = parsed.data.items.map((reqItem) => {
    const v = variantMap.get(reqItem.variantId);
    if (!v || !v.isActive || v.product.isArchived) {
      hasAdjustments = true;
      return {
        variantId: reqItem.variantId,
        productId: v?.product.id ?? "",
        slug: v?.product.slug ?? "",
        productName: v?.product.name ?? "Unavailable Item",
        size: v?.size ?? "-",
        design: v?.design ?? "-",
        imageUrl: "",
        unitPricePesewas: 0,
        requestedQuantity: reqItem.quantity,
        availableStock: 0,
        adjustedQuantity: 0,
        lineTotalPesewas: 0,
        status: "UNAVAILABLE" as const,
      };
    }

    const images = Array.isArray(v.product.images)
      ? (v.product.images as Array<{ url?: string; design?: string }>)
      : [];
    const matchedImage =
      v.imageUrl ||
      images.find((img) => img.design === v.design)?.url ||
      images[0]?.url ||
      "";

    if (v.stock !== null && v.stock <= 0) {
      hasAdjustments = true;
      return {
        variantId: v.id,
        productId: v.product.id,
        slug: v.product.slug,
        productName: v.product.name,
        size: v.size,
        design: v.design,
        imageUrl: matchedImage,
        unitPricePesewas: v.pricePesewas,
        requestedQuantity: reqItem.quantity,
        availableStock: 0,
        adjustedQuantity: 0,
        lineTotalPesewas: 0,
        status: "OUT_OF_STOCK" as const,
      };
    }

    const availableStock = v.stock === null ? 9999 : v.stock;
    const adjustedQuantity = Math.min(reqItem.quantity, availableStock);
    if (adjustedQuantity !== reqItem.quantity) {
      hasAdjustments = true;
    }

    const lineTotalPesewas = adjustedQuantity * v.pricePesewas;
    subtotalPesewas += lineTotalPesewas;

    return {
      variantId: v.id,
      productId: v.product.id,
      slug: v.product.slug,
      productName: v.product.name,
      size: v.size,
      design: v.design,
      imageUrl: matchedImage,
      unitPricePesewas: v.pricePesewas,
      requestedQuantity: reqItem.quantity,
      availableStock,
      adjustedQuantity,
      lineTotalPesewas,
      status:
        adjustedQuantity < reqItem.quantity
          ? ("QUANTITY_ADJUSTED" as const)
          : ("AVAILABLE" as const),
    };
  });

  return NextResponse.json({
    items: validatedItems,
    subtotalPesewas,
    hasAdjustments,
  });
}

