import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { adminProductSchema } from "@/lib/validations";
import { jsonError, zodValidationError } from "@/lib/api-response";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      variants: {
        orderBy: [{ design: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!product) {
    return jsonError("NOT_FOUND", "Product not found.", 404);
  }

  return NextResponse.json({ data: product });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { variants: true },
  });

  if (!existing) {
    return jsonError("NOT_FOUND", "Product not found.", 404);
  }

  const body = await request.json().catch(() => null);
  const parsed = adminProductSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  const data = parsed.data;

  // Check slug collision against other products
  const slugCollision = await prisma.product.findFirst({
    where: { slug: data.slug, id: { not: id } },
    select: { id: true },
  });
  if (slugCollision) {
    return jsonError(
      "DUPLICATE_SLUG",
      `Another product already uses slug "${data.slug}".`,
      409
    );
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const incomingIds = new Set(
        data.variants.map((v) => v.id).filter(Boolean) as string[]
      );

      // Deactivate or remove variants that were removed in the editor
      for (const oldVariant of existing.variants) {
        if (!incomingIds.has(oldVariant.id)) {
          const orderCount = await tx.orderItem.count({
            where: { variantId: oldVariant.id },
          });
          if (orderCount > 0) {
            await tx.productVariant.update({
              where: { id: oldVariant.id },
              data: { isActive: false, stock: 0 },
            });
          } else {
            await tx.productVariant.delete({
              where: { id: oldVariant.id },
            });
          }
        }
      }

      // Update existing variants or create new ones
      for (const v of data.variants) {
        if (v.id && existing.variants.some((ev) => ev.id === v.id)) {
          await tx.productVariant.update({
            where: { id: v.id },
            data: {
              sku: v.sku,
              size: v.size,
              design: v.design,
              colorHex: v.colorHex ?? null,
              pricePesewas: v.pricePesewas,
              stock: v.stock,
              imageUrl: v.imageUrl ?? null,
              isActive: v.isActive,
            },
          });
        } else {
          await tx.productVariant.create({
            data: {
              productId: id,
              sku: v.sku,
              size: v.size,
              design: v.design,
              colorHex: v.colorHex ?? null,
              pricePesewas: v.pricePesewas,
              stock: v.stock,
              imageUrl: v.imageUrl ?? null,
              isActive: v.isActive,
            },
          });
        }
      }

      return tx.product.update({
        where: { id },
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
        },
        include: { variants: true },
      });
    });

    return NextResponse.json({ data: updated });
  } catch (err) {
    return jsonError(
      "UPDATE_FAILED",
      err instanceof Error ? err.message : "Failed to update product.",
      400
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { _count: { select: { orderItems: true } } },
  });

  if (!product) {
    return jsonError("NOT_FOUND", "Product not found.", 404);
  }

  // Soft-archive if historical orders reference this product so receipts stay valid
  if (product._count.orderItems > 0) {
    await prisma.$transaction([
      prisma.product.update({
        where: { id },
        data: { isArchived: true },
      }),
      prisma.productVariant.updateMany({
        where: { productId: id },
        data: { isActive: false, stock: 0 },
      }),
    ]);

    return NextResponse.json({ deleted: false, archived: true });
  }

  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ deleted: true, archived: false });
}

