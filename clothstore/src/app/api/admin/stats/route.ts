import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { orderCode } from "@/lib/utils";

const IST_MS = 5.5 * 60 * 60 * 1000; // "today" and "this month" follow Indian time

function istStarts() {
  const ist = new Date(Date.now() + IST_MS);
  const day = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - IST_MS;
  const month = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), 1) - IST_MS;
  return { today: new Date(day), month: new Date(month) };
}

// Admin dashboard numbers
export async function GET() {
  const g = await requireAdmin();
  if ("error" in g) return g.error;

  const { today, month } = istStarts();

  const [pending, ordersToday, salesMonth, toCollect, customers, active, outOfStock, hidden, recentPending] =
    await Promise.all([
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { createdAt: { gte: today }, status: { not: "CANCELLED" } } }),
      // sales = confirmed + delivered orders this month
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: { in: ["CONFIRMED", "DELIVERED"] }, createdAt: { gte: month } },
      }),
      // money still to collect = confirmed/delivered orders not marked Paid
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: { in: ["CONFIRMED", "DELIVERED"] }, paymentStatus: { in: ["UNPAID", "COD"] } },
      }),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({ where: { isActive: true, stock: { lte: 0 } } }),
      prisma.product.count({ where: { isActive: false } }),
      prisma.order.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, number: true, customerName: true, totalAmount: true, createdAt: true },
      }),
    ]);

  return NextResponse.json({
    pending,
    ordersToday,
    salesMonth: salesMonth._sum.totalAmount ?? 0,
    toCollect: toCollect._sum.totalAmount ?? 0,
    customers,
    products: { active, outOfStock, hidden },
    recentPending: recentPending.map((o) => ({
      id: o.id,
      code: orderCode(o.number),
      customerName: o.customerName,
      totalAmount: o.totalAmount,
      createdAt: o.createdAt,
    })),
  });
}