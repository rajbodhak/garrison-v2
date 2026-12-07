import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";

const PAGE_SIZE = 20;

// Admin: customer list, with how many orders each has placed and how much they spent.
// GET /api/admin/users?q=ravi&page=1
export async function GET(req: NextRequest) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;

  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1));
  const q = sp.get("q")?.trim();

  const where: Prisma.UserWhereInput = {};
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
    }),
    prisma.user.count({ where }),
  ]);

  // orders that were not cancelled
  const stats = await prisma.order.groupBy({
    by: ["userId"],
    where: { userId: { in: users.map((u) => u.id) }, status: { not: "CANCELLED" } },
    _sum: { totalAmount: true },
    _count: { _all: true },
    _max: { createdAt: true },
  });
  const byUser = new Map(stats.map((s) => [s.userId, s]));

  return NextResponse.json({
    items: users.map((u) => {
      const s = byUser.get(u.id);
      return {
        ...u,
        orders: s?._count._all ?? 0,
        spent: s?._sum.totalAmount ?? 0,
        lastOrderAt: s?._max.createdAt ?? null,
      };
    }),
    total,
    page,
    pageSize: PAGE_SIZE,
  });
}