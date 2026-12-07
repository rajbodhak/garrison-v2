import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { requireAdmin } from "@/lib/guards";
import { productPatch } from "@/lib/validators";

type Ctx = { params: Promise<{ id: string }> };

// After any admin change, drop the cached copies of the home page and product pages
// so customers see the change immediately.
function refreshShopPages() {
  revalidatePath("/");
  revalidatePath("/product/[slug]", "page");
}

// Public: fetch by id OR slug (admins can also open hidden products, to edit them)
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";

  const product = await prisma.product.findFirst({
    where: { OR: [{ id }, { slug: id }], ...(isAdmin ? {} : { isActive: true }) },
    include: { category: { select: { name: true, slug: true, parent: { select: { name: true, slug: true } } } } },
  });
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(product);
}

// Admin: edit (also used for the quick "out of stock" and "hide" buttons)
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;

  const parsed = productPatch.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  try {
    const d = parsed.data;
    const product = await prisma.product.update({
      where: { id },
      data: { ...d, ...(d.stock !== undefined ? { inStock: d.stock > 0 } : {}) },
    });
    refreshShopPages();
    return NextResponse.json(product);
  } catch {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
}

// Admin: delete permanently. Old orders keep their saved name, size and price
// (the link to the product is simply cleared).
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;

  try {
    await prisma.product.delete({ where: { id } });
    refreshShopPages();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
}