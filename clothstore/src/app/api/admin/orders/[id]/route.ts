import { NextRequest, NextResponse } from "next/server";
import type { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { orderStatusInput } from "@/lib/validators";

const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

// Admin: manually confirm / deliver / cancel an order
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;

  const parsed = orderStatusInput.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const next = parsed.data.status;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (!ALLOWED[order.status].includes(next)) {
    return NextResponse.json({ error: `Cannot change ${order.status} to ${next}` }, { status: 400 });
  }

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: next,
      ...(next === "CONFIRMED" ? { confirmedAt: new Date(), confirmedById: g.user.id } : {}),
    },
  });
  return NextResponse.json(updated);
}