import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { CategorySlug, ProductSize } from "@prisma/client";
import { prisma } from "@/lib/db";
import { PRODUCTS } from "@/data/products";
import { createOrderSchema } from "@/lib/validations";
import { jsonError, zodValidationError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isValidGhanaPhone, normalizeGhanaPhone } from "@/lib/phone";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `BA-${y}${m}${d}-${suffix}`;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `create-order:${ip}`,
    limit: 20,
    windowMs: 15 * 60_000,
  });
  if (!rl.allowed) {
    return jsonError(
      "RATE_LIMITED",
      "Too many order attempts. Please wait a few minutes and try again.",
      429
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  const { customerName, customerPhone, idempotencyKey, deliveryNotes, items } =
    parsed.data;

  // Normalize Ghana phone numbers when valid, otherwise keep cleaned digits/+
  const normalizedPhone = isValidGhanaPhone(customerPhone)
    ? normalizeGhanaPhone(customerPhone)
    : customerPhone;

  if (!/^\+?[0-9]{9,15}$/.test(normalizedPhone)) {
    return jsonError(
      "INVALID_PHONE",
      "Please enter a valid Ghana or international phone number.",
      400
    );
  }

  // Prevent duplicate orders from repeated clicks / retries
  const existingOrder = await prisma.order.findUnique({
    where: { idempotencyKey },
    include: { items: true },
  });

  if (existingOrder) {
    return NextResponse.json(
      {
        data: {
          id: existingOrder.id,
          orderNumber: existingOrder.orderNumber,
          status: existingOrder.status,
          paymentStatus: existingOrder.paymentStatus,
          customerName: existingOrder.customerName,
          customerPhone: existingOrder.customerPhone,
          totalPesewas: existingOrder.totalPesewas,
          createdAt: existingOrder.createdAt.toISOString(),
          items: existingOrder.items.map((i) => ({
            productName: i.productNameSnapshot,
            design: i.variantDesignSnapshot,
            size: i.variantSizeSnapshot,
            quantity: i.quantity,
            unitPricePesewas: i.unitPricePesewas,
            lineTotalPesewas: i.lineTotalPesewas,
          })),
        },
        duplicatePrevented: true,
      },
      { status: 200 }
    );
  }

  // Build lookup from static catalog so storefront IDs resolve reliably
  const staticVariantMap = new Map(
    PRODUCTS.flatMap((p) =>
      p.variants.map((v) => [v.id, { product: p, variant: v }] as const)
    )
  );

  try {
    const created = await prisma.$transaction(async (tx) => {
      const resolvedItems: Array<{
        productId: string;
        variantId: string;
        productNameSnapshot: string;
        variantSizeSnapshot: string;
        variantDesignSnapshot: string;
        skuSnapshot: string;
        unitPricePesewas: number;
        quantity: number;
        lineTotalPesewas: number;
      }> = [];

      let subtotalPesewas = 0;

      for (const reqItem of items) {
        let dbVariant = UUID_REGEX.test(reqItem.variantId)
          ? await tx.productVariant.findUnique({
              where: { id: reqItem.variantId },
              include: { product: true },
            })
          : null;

        if (!dbVariant) {
          const staticMatch = staticVariantMap.get(reqItem.variantId);
          if (!staticMatch) {
            throw new Error(`PRODUCT_NOT_FOUND:${reqItem.variantId}`);
          }

          const { product: sp, variant: sv } = staticMatch;

          dbVariant = await tx.productVariant.findUnique({
            where: { sku: sv.sku },
            include: { product: true },
          });

          if (!dbVariant) {
            // Ensure product & variant exist in Supabase for foreign-key & analytics integrity
            const dbProduct = await tx.product.upsert({
              where: { slug: sp.slug },
              update: {},
              create: {
                name: sp.name,
                slug: sp.slug,
                description: sp.description,
                category: sp.category as CategorySlug,
                basePricePesewas: sp.basePricePesewas,
                images: sp.images.map((img) => ({
                  url: img.url,
                  publicId: img.publicId,
                  alt: img.alt,
                  design: img.design,
                })),
                isFeatured: sp.isFeatured,
                isNewArrival: sp.isNewArrival,
                isArchived: false,
              },
            });

            dbVariant = await tx.productVariant.upsert({
              where: { sku: sv.sku },
              update: {},
              create: {
                productId: dbProduct.id,
                sku: sv.sku,
                size: sv.size as ProductSize,
                design: sv.design,
                colorHex: sv.colorHex,
                pricePesewas: sv.pricePesewas,
                stock: sv.stock,
                imageUrl: sv.imageUrl,
                isActive: true,
              },
              include: { product: true },
            });
          }
        }

        if (!dbVariant.isActive || dbVariant.product.isArchived) {
          throw new Error(`PRODUCT_UNAVAILABLE:${dbVariant.product.name}`);
        }

        if (dbVariant.stock !== null && dbVariant.stock < reqItem.quantity) {
          throw new Error(
            `INSUFFICIENT_STOCK:${dbVariant.product.name} (${dbVariant.design}/${dbVariant.size})`
          );
        }

        const unitPricePesewas = dbVariant.pricePesewas;
        const lineTotalPesewas = unitPricePesewas * reqItem.quantity;
        subtotalPesewas += lineTotalPesewas;

        resolvedItems.push({
          productId: dbVariant.productId,
          variantId: dbVariant.id,
          productNameSnapshot: dbVariant.product.name,
          variantSizeSnapshot: dbVariant.size,
          variantDesignSnapshot: dbVariant.design,
          skuSnapshot: dbVariant.sku,
          unitPricePesewas,
          quantity: reqItem.quantity,
          lineTotalPesewas,
        });
      }

      // Generate unique order number
      let orderNumber = generateOrderNumber();
      for (let attempt = 0; attempt < 5; attempt++) {
        const collision = await tx.order.findUnique({
          where: { orderNumber },
          select: { id: true },
        });
        if (!collision) break;
        orderNumber = generateOrderNumber();
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          status: "AWAITING_PAYMENT",
          paymentStatus: "UNPAID",
          customerName,
          customerPhone: normalizedPhone,
          deliveryAddress: "Confirmed via WhatsApp",
          deliveryCity: "Ghana",
          deliveryRegion: "GREATER_ACCRA",
          deliveryNotes: deliveryNotes || null,
          paymentMethod: "MOMO",
          subtotalPesewas,
          deliveryFeePesewas: 0,
          totalPesewas: subtotalPesewas,
          idempotencyKey,
          items: {
            create: resolvedItems,
          },
          auditLogs: {
            create: {
              previousStatus: "NEW",
              newStatus: "AWAITING_PAYMENT",
              paymentStatus: "UNPAID",
              notes: "Order created via WhatsApp checkout (awaiting Mobile Money verification).",
              amountPesewas: subtotalPesewas,
              actorEmail: "customer",
            },
          },
        },
        include: { items: true },
      });

      return order;
    });

    return NextResponse.json(
      {
        data: {
          id: created.id,
          orderNumber: created.orderNumber,
          status: created.status,
          paymentStatus: created.paymentStatus,
          customerName: created.customerName,
          customerPhone: created.customerPhone,
          totalPesewas: created.totalPesewas,
          createdAt: created.createdAt.toISOString(),
          items: created.items.map((i) => ({
            productName: i.productNameSnapshot,
            design: i.variantDesignSnapshot,
            size: i.variantSizeSnapshot,
            quantity: i.quantity,
            unitPricePesewas: i.unitPricePesewas,
            lineTotalPesewas: i.lineTotalPesewas,
          })),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not create order.";
    if (msg.startsWith("PRODUCT_NOT_FOUND:")) {
      return jsonError(
        "PRODUCT_NOT_FOUND",
        "One of the selected items is no longer available.",
        400
      );
    }
    if (msg.startsWith("PRODUCT_UNAVAILABLE:")) {
      return jsonError(
        "PRODUCT_UNAVAILABLE",
        `${msg.split(":")[1]} is currently unavailable.`,
        400
      );
    }
    if (msg.startsWith("INSUFFICIENT_STOCK:")) {
      return jsonError(
        "INSUFFICIENT_STOCK",
        `Insufficient stock for ${msg.split(":")[1]}.`,
        400
      );
    }
    console.error("[orders:create] Failed to create order:", err);
    return jsonError(
      "ORDER_CREATE_FAILED",
      "Unable to save your order right now. Please try again.",
      500
    );
  }
}
