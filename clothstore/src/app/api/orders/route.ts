import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/guards";
import { orderInput } from "@/lib/validators";
import { orderCode } from "@/lib/utils";
import { buildOrderMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

// Thrown inside the order transaction when there is not enough stock
class StockError extends Error {
  product: string;
  left: number;
  constructor(product: string, left: number) {
    super("Not enough stock");
    this.product = product;
    this.left = left;
  }
}

// Logged-in user's own orders
export async function GET() {
  const g = await requireUser();
  if ("error" in g) return g.error;

  const orders = await prisma.order.findMany({
    where: { userId: g.user.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });
  return NextResponse.json(orders.map((o) => ({ ...o, code: orderCode(o.number) })));
}

// Create order (status PENDING) and return the WhatsApp link.
// Cart lives in the browser; prices AND stock are always re-checked here on the server.
export async function POST(req: NextRequest) {
  const g = await requireUser();
  if ("error" in g) return g.error;

  const parsed = orderInput.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { items, customerName, customerPhone, note } = parsed.data;

  // Anti-spam: at most 3 orders in 10 minutes, and at most 5 orders waiting for confirmation
  const since = new Date(Date.now() - 10 * 60 * 1000);
  const [recent, waiting] = await Promise.all([
    prisma.order.count({ where: { userId: g.user.id, createdAt: { gte: since } } }),
    prisma.order.count({ where: { userId: g.user.id, status: "PENDING" } }),
  ]);
  if (recent >= 3) {
    return NextResponse.json({ error: "Too many orders in a short time. Please wait a few minutes." }, { status: 429 });
  }
  if (waiting >= 5) {
    return NextResponse.json(
      { error: "You already have several orders waiting for confirmation. Please wait for the shop to confirm them." },
      { status: 429 }
    );
  }

  const ids = [...new Set(items.map((i) => i.productId))];
  const products = await prisma.product.findMany({ where: { id: { in: ids }, isActive: true } });
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: {
    productId: string;
    name: string;
    price: number;
    size: string;
    qty: number;
    image: string | null;
  }[] = [];

  for (const it of items) {
    const p = byId.get(it.productId);
    if (!p) return NextResponse.json({ error: "A product in your cart is no longer available" }, { status: 400 });
    if (p.stock <= 0) return NextResponse.json({ error: `${p.name} is sold out` }, { status: 409 });
    if (p.sizes.length && !p.sizes.includes(it.size)) {
      return NextResponse.json({ error: `Size ${it.size} not available for ${p.name}` }, { status: 400 });
    }
    lines.push({
      productId: p.id,
      name: p.name,
      price: p.price,
      size: it.size,
      qty: it.qty,
      image: p.images[0] ?? null,
    });
  }

  const totalAmount = lines.reduce((s, l) => s + l.price * l.qty, 0);

  let order;
  try {
    // all-or-nothing: take the stock and create the order together
    order = await prisma.$transaction(async (tx) => {
      for (const l of lines) {
        // this only succeeds if enough pieces are still left, even if two people order at once
        const res = await tx.product.updateMany({
          where: { id: l.productId, isActive: true, stock: { gte: l.qty } },
          data: { stock: { decrement: l.qty } },
        });
        if (res.count === 0) {
          const cur = await tx.product.findUnique({ where: { id: l.productId }, select: { stock: true } });
          throw new StockError(l.name, cur?.stock ?? 0);
        }
      }
      await tx.product.updateMany({ where: { id: { in: ids }, stock: { lte: 0 } }, data: { inStock: false } });

      return tx.order.create({
        data: {
          userId: g.user.id,
          totalAmount,
          customerName,
          customerPhone,
          note,
          items: { create: lines },
        },
        include: { items: true },
      });
    });
  } catch (e) {
    if (e instanceof StockError) {
      const msg =
        e.left <= 0
          ? `Sorry, ${e.product} was just sold out. Please remove it from your cart.`
          : `Only ${e.left} of ${e.product} left. Please reduce the quantity.`;
      return NextResponse.json({ error: msg }, { status: 409 });
    }
    throw e;
  }

  // remember phone for next checkout
  await prisma.user.update({ where: { id: g.user.id }, data: { phone: customerPhone } });

  // show the new stock on the shop right away
  revalidatePath("/");
  revalidatePath("/product/[slug]", "page");

  const code = orderCode(order.number);
  const whatsappUrl = buildWhatsAppUrl(
    buildOrderMessage({ code, customerName, customerPhone, note, totalAmount, items: lines })
  );

  return NextResponse.json({ ...order, code, whatsappUrl }, { status: 201 });
}