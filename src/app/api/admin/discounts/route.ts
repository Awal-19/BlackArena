import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError } from "@/lib/api-response";

export async function GET(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const codes = await prisma.discountCode.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ data: codes });
}

export async function POST(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const body = await request.json().catch(() => null);
  const code =
    typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
  const type = body?.type === "PERCENTAGE" ? "PERCENTAGE" : "FIXED";
  const value = Math.round(Number(body?.value ?? 0));
  const usageLimit =
    body?.usageLimit !== null &&
    body?.usageLimit !== undefined &&
    body?.usageLimit !== ""
      ? Math.max(1, Math.round(Number(body.usageLimit)))
      : null;
  const startsAt = body?.startsAt ? new Date(body.startsAt) : null;
  const endsAt = body?.endsAt ? new Date(body.endsAt) : null;
  const active = body?.active !== false;

  if (!code || code.length < 2) {
    return jsonError("VALIDATION_ERROR", "Discount code is required.", 400);
  }
  if (!Number.isFinite(value) || value <= 0) {
    return jsonError("VALIDATION_ERROR", "Discount value must be > 0.", 400);
  }
  if (type === "PERCENTAGE" && value > 100) {
    return jsonError(
      "VALIDATION_ERROR",
      "Percentage discount cannot exceed 100%.",
      400
    );
  }

  const created = await prisma.discountCode.create({
    data: {
      code,
      type,
      value,
      usageLimit,
      startsAt,
      endsAt,
      active,
    },
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
