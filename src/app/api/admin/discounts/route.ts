import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError, zodValidationError } from "@/lib/api-response";

const createDiscountSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Discount code must be at least 2 characters.")
    .max(40, "Discount code must be 40 characters or fewer.")
    .transform((s) => s.toUpperCase()),
  type: z.enum(["PERCENTAGE", "FIXED"]).default("FIXED"),
  value: z.coerce.number().int().min(1, "Discount value must be > 0."),
  usageLimit: z
    .union([z.coerce.number().int().min(1), z.literal(""), z.null(), z.undefined()])
    .transform((v) => (v === "" || v === undefined ? null : v)),
  startsAt: z
    .union([z.string().datetime({ offset: true }), z.string().min(1), z.null(), z.undefined()])
    .optional(),
  endsAt: z
    .union([z.string().datetime({ offset: true }), z.string().min(1), z.null(), z.undefined()])
    .optional(),
  active: z.boolean().optional().default(true),
});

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
  const parsed = createDiscountSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  const { code, type, value, usageLimit, active } = parsed.data;
  if (type === "PERCENTAGE" && value > 100) {
    return jsonError(
      "VALIDATION_ERROR",
      "Percentage discount cannot exceed 100%.",
      400
    );
  }

  const startsAt = parsed.data.startsAt ? new Date(parsed.data.startsAt) : null;
  const endsAt = parsed.data.endsAt ? new Date(parsed.data.endsAt) : null;
  if ((startsAt && Number.isNaN(startsAt.getTime())) || (endsAt && Number.isNaN(endsAt.getTime()))) {
    return jsonError("VALIDATION_ERROR", "Invalid discount date.", 400);
  }

  try {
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
  } catch (err: unknown) {
    const prismaCode =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (prismaCode === "P2002") {
      return jsonError("DUPLICATE_CODE", "That discount code already exists.", 409);
    }
    return jsonError("CREATE_FAILED", "Could not create discount code.", 500);
  }
}
