import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError, zodValidationError } from "@/lib/api-response";

const patchDiscountSchema = z.object({
  active: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = patchDiscountSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  try {
    const updated = await prisma.discountCode.update({
      where: { id },
      data: {
        ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
      },
    });
    return NextResponse.json({ data: updated });
  } catch {
    return jsonError("NOT_FOUND", "Discount code not found.", 404);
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
  try {
    await prisma.discountCode.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch {
    return jsonError("NOT_FOUND", "Discount code not found.", 404);
  }
}
