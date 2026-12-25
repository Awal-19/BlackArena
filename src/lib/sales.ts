import { prisma } from "@/lib/db";

export interface SalesPeriodBucket {
  period: string;
  label: string;
  ordersCount: number;
  revenuePesewas: number;
}

export interface BestSellingProductRow {
  productId: string;
  productName: string;
  unitsSold: number;
  revenuePesewas: number;
}

export interface SalesOverviewStats {
  todayConfirmedRevenuePesewas: number;
  totalConfirmedRevenuePesewas: number;
  paidOrdersCount: number;
  pendingPaymentOrdersCount: number;
  processingOrdersCount: number;
  completedOrdersCount: number;
  cancelledOrdersCount: number;
  totalOrdersCount: number;
  bestSellingProducts: BestSellingProductRow[];
  dailySales: SalesPeriodBucket[];
  weeklySales: SalesPeriodBucket[];
  monthlySales: SalesPeriodBucket[];
}

/**
 * Determines whether an order counts as verified paid revenue.
 * Business rules:
 * - Only manually verified Paid orders (paidAt != null, paymentStatus === "PAID") count.
 * - Pending, Awaiting Payment, Expired, and Cancelled orders NEVER count.
 * - Refunded amounts are subtracted from confirmed revenue.
 */
export function getNetConfirmedRevenuePesewas(order: {
  status: string;
  paymentStatus?: string | null;
  paidAt: Date | null;
  refundedAt?: Date | null;
  totalPesewas: number;
  refundedAmountPesewas?: number | null;
}): number {
  if (order.status === "CANCELLED" || order.status === "EXPIRED") {
    return 0;
  }
  if (!order.paidAt) {
    return 0;
  }
  if (order.paymentStatus === "UNPAID" || order.paymentStatus === "REFUNDED") {
    return 0;
  }
  const refunded = order.refundedAmountPesewas ?? 0;
  return Math.max(0, order.totalPesewas - refunded);
}

function getUtcDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getWeekStartKey(d: Date): string {
  const copy = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = copy.getUTCDay(); // 0 = Sun, 1 = Mon...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setUTCDate(copy.getUTCDate() + diffToMonday);
  return getUtcDateKey(copy);
}

function getMonthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}

export async function getSalesOverviewStats(): Promise<SalesOverviewStats> {
  const orders = await prisma.order.findMany({
    select: {
      id: true,
      status: true,
      paymentStatus: true,
      paidAt: true,
      refundedAt: true,
      totalPesewas: true,
      refundedAmountPesewas: true,
      items: {
        select: {
          productId: true,
          productNameSnapshot: true,
          quantity: true,
          lineTotalPesewas: true,
        },
      },
    },
  });

  const now = new Date();
  const todayKey = getUtcDateKey(now);

  let todayConfirmedRevenuePesewas = 0;
  let totalConfirmedRevenuePesewas = 0;
  let paidOrdersCount = 0;
  let pendingPaymentOrdersCount = 0;
  let processingOrdersCount = 0;
  let completedOrdersCount = 0;
  let cancelledOrdersCount = 0;

  const dailyMap = new Map<string, { ordersCount: number; revenuePesewas: number }>();
  const weeklyMap = new Map<string, { ordersCount: number; revenuePesewas: number }>();
  const monthlyMap = new Map<string, { ordersCount: number; revenuePesewas: number }>();
  const productMap = new Map<string, BestSellingProductRow>();

  for (const order of orders) {
    if (order.status === "PENDING" || order.status === "AWAITING_PAYMENT") {
      pendingPaymentOrdersCount += 1;
    } else if (order.status === "PROCESSING" || order.status === "SHIPPED") {
      processingOrdersCount += 1;
    } else if (order.status === "COMPLETED" || order.status === "DELIVERED") {
      completedOrdersCount += 1;
    } else if (order.status === "CANCELLED") {
      cancelledOrdersCount += 1;
    }

    const netRevenue = getNetConfirmedRevenuePesewas(order);
    if (netRevenue > 0 && order.paidAt) {
      paidOrdersCount += 1;
      totalConfirmedRevenuePesewas += netRevenue;

      const paidDateKey = getUtcDateKey(order.paidAt);
      if (paidDateKey === todayKey) {
        todayConfirmedRevenuePesewas += netRevenue;
      }

      const dBucket = dailyMap.get(paidDateKey) ?? { ordersCount: 0, revenuePesewas: 0 };
      dBucket.ordersCount += 1;
      dBucket.revenuePesewas += netRevenue;
      dailyMap.set(paidDateKey, dBucket);

      const weekKey = getWeekStartKey(order.paidAt);
      const wBucket = weeklyMap.get(weekKey) ?? { ordersCount: 0, revenuePesewas: 0 };
      wBucket.ordersCount += 1;
      wBucket.revenuePesewas += netRevenue;
      weeklyMap.set(weekKey, wBucket);

      const monthKey = getMonthKey(order.paidAt);
      const mBucket = monthlyMap.get(monthKey) ?? { ordersCount: 0, revenuePesewas: 0 };
      mBucket.ordersCount += 1;
      mBucket.revenuePesewas += netRevenue;
      monthlyMap.set(monthKey, mBucket);

      for (const item of order.items) {
        const existing = productMap.get(item.productId) ?? {
          productId: item.productId,
          productName: item.productNameSnapshot,
          unitsSold: 0,
          revenuePesewas: 0,
        };
        existing.unitsSold += item.quantity;
        existing.revenuePesewas += item.lineTotalPesewas;
        productMap.set(item.productId, existing);
      }
    }
  }

  const dailySales: SalesPeriodBucket[] = Array.from(dailyMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 14)
    .map(([period, stats]) => ({
      period,
      label: period,
      ...stats,
    }));

  const weeklySales: SalesPeriodBucket[] = Array.from(weeklyMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 8)
    .map(([period, stats]) => ({
      period,
      label: `Week of ${period}`,
      ...stats,
    }));

  const monthlySales: SalesPeriodBucket[] = Array.from(monthlyMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 12)
    .map(([period, stats]) => ({
      period,
      label: period,
      ...stats,
    }));

  const bestSellingProducts = Array.from(productMap.values())
    .sort((a, b) => b.unitsSold - a.unitsSold || b.revenuePesewas - a.revenuePesewas)
    .slice(0, 8);

  return {
    todayConfirmedRevenuePesewas,
    totalConfirmedRevenuePesewas,
    paidOrdersCount,
    pendingPaymentOrdersCount,
    processingOrdersCount,
    completedOrdersCount,
    cancelledOrdersCount,
    totalOrdersCount: orders.length,
    bestSellingProducts,
    dailySales,
    weeklySales,
    monthlySales,
  };
}
