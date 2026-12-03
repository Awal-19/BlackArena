import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError } from "@/lib/api-response";

function csvCell(value: unknown): string {
  let str = String(value ?? "");
  // Prevent CSV/spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const statusParam = request.nextUrl.searchParams.get("status");
  const validStatuses = new Set<string>(Object.values(OrderStatus));
  const where =
    statusParam && validStatuses.has(statusParam)
      ? { status: statusParam as OrderStatus }
      : {};

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  const headers = [
    "OrderNumber",
    "Status",
    "CustomerName",
    "Phone",
    "Email",
    "Region",
    "City",
    "Address",
    "SubtotalPesewas",
    "DeliveryFeePesewas",
    "TotalPesewas",
    "Items",
    "CreatedAt",
  ];

  const rows = orders.map((o) => {
    const itemsSummary = o.items
      .map(
        (i) =>
          `${i.quantity}x ${i.productNameSnapshot} (${i.variantDesignSnapshot}/${i.variantSizeSnapshot})`
      )
      .join("; ");
    return [
      o.orderNumber,
      o.status,
      o.customerName,
      o.customerPhone,
      o.customerEmail ?? "",
      o.deliveryRegion,
      o.deliveryCity,
      o.deliveryAddress,
      o.subtotalPesewas,
      o.deliveryFeePesewas,
      o.totalPesewas,
      itemsSummary,
      o.createdAt.toISOString(),
    ]
      .map(csvCell)
      .join(",");
  });

  const csv = [headers.map(csvCell).join(","), ...rows].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="blackarena-orders.csv"',
      "Cache-Control": "no-store",
    },
  });
}
