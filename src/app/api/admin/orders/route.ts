import { NextRequest, NextResponse } from "next/server";
import { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError } from "@/lib/api-response";

const VALID_STATUSES = new Set<string>([
  "PENDING",
  "AWAITING_PAYMENT",
  "PAID",
  "PROCESSING",
  "COMPLETED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "EXPIRED",
]);

export async function GET(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const { searchParams } = request.nextUrl;
  const statusParam = searchParams.get("status")?.trim() ?? "";
  const search = searchParams.get("q")?.trim() ?? "";
  const fromParam = searchParams.get("from")?.trim() ?? "";
  const toParam = searchParams.get("to")?.trim() ?? "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(searchParams.get("limit") ?? "50", 10) || 50)
  );

  const where: Prisma.OrderWhereInput = {};

  if (statusParam && VALID_STATUSES.has(statusParam)) {
    where.status = statusParam as OrderStatus;
  }

  if (fromParam || toParam) {
    const createdAtFilter: Prisma.DateTimeFilter = {};
    if (fromParam) {
      const fromDate = new Date(`${fromParam}T00:00:00.000Z`);
      if (!Number.isNaN(fromDate.getTime())) {
        createdAtFilter.gte = fromDate;
      }
    }
    if (toParam) {
      const toDate = new Date(`${toParam}T23:59:59.999Z`);
      if (!Number.isNaN(toDate.getTime())) {
        createdAtFilter.lte = toDate;
      }
    }
    if (Object.keys(createdAtFilter).length > 0) {
      where.createdAt = createdAtFilter;
    }
  }

  if (search) {
    where.OR = [
      { orderNumber: { contains: search } },
      { customerName: { contains: search } },
      { customerPhone: { contains: search } },
    ];
  }

  const [totalItems, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        items: true,
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        auditLogs: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    }),
  ]);

  return NextResponse.json({
    data: orders,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  });
}
