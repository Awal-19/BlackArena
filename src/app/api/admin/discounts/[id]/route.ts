import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError } from "@/lib/api-response";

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
  const active = typeof body?.active === "boolean" ? body.active : undefined;

  const updated = await prisma.discountCode.update({
    where: { id },
    data: { ...(active !== undefined ? { active } : {}) },
  });

  return NextResponse.json({ data: updated });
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
  await prisma.discountCode.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
