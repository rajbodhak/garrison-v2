import { NextRequest, NextResponse } from "next/server";
import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { orderCode } from "@/lib/utils";

const STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "DELIVERED", "CANCELLED"];

// GET /api/admin/orders?status=PENDING&page=1
export async function GET(req: NextRequest) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;

  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1));
  const pageSize = 20;
  const status = sp.get("status") as OrderStatus | null;

  const where: Prisma.OrderWhereInput = {};
  if (status && STATUSES.includes(status)) where.status = status;

  const [orders, total, pendingCount] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { items: true, user: { select: { name: true, email: true } } },
    }),
    prisma.order.count({ where }),
    prisma.order.count({ where: { status: "PENDING" } }),
  ]);

  return NextResponse.json({
    items: orders.map((o) => ({ ...o, code: orderCode(o.number) })),
    total,
    page,
    pageSize,
    pendingCount,
  });
}