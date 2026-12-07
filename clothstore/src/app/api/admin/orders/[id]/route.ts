import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { orderUpdateInput } from "@/lib/validators";

// Order progress (separate from payment)
const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

// Admin: update order status and/or payment status.
// Cancelling an order puts its items back into stock.
// Body examples:
//   { "status": "CONFIRMED" }
//   { "paymentStatus": "COD" }          (UNPAID | COD | PAID)
//   { "status": "DELIVERED", "paymentStatus": "PAID" }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;

  const parsed = orderUpdateInput.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { status, paymentStatus } = parsed.data;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (status && !ALLOWED[order.status].includes(status)) {
    return NextResponse.json({ error: `Cannot change ${order.status} to ${status}` }, { status: 400 });
  }

  const finalStatus = status ?? order.status;
  if (paymentStatus && finalStatus === "CANCELLED") {
    return NextResponse.json({ error: "Cannot change payment of a cancelled order" }, { status: 400 });
  }

  const data: Prisma.OrderUpdateInput = {};
  if (status) {
    data.status = status;
    if (status === "CONFIRMED") {
      data.confirmedAt = new Date();
      data.confirmedById = g.user.id;
    }
  }
  if (paymentStatus) {
    data.paymentStatus = paymentStatus;
    data.paidAt = paymentStatus === "PAID" ? new Date() : null;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.order.update({ where: { id }, data });

    if (status === "CANCELLED") {
      // give the pieces back (products that were deleted have no link, so they are skipped)
      const items = await tx.orderItem.findMany({
        where: { orderId: id, productId: { not: null } },
        select: { productId: true, qty: true },
      });
      for (const it of items) {
        await tx.product.updateMany({
          where: { id: it.productId! },
          data: { stock: { increment: it.qty }, inStock: true },
        });
      }
    }
    return u;
  });

  if (status === "CANCELLED") {
    revalidatePath("/");
    revalidatePath("/product/[slug]", "page");
  }
  return NextResponse.json(updated);
}