import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { productPatch } from "@/lib/validators";

type Ctx = { params: Promise<{ id: string }> };

// Public: fetch by id OR slug
export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const product = await prisma.product.findFirst({
    where: { OR: [{ id }, { slug: id }], isActive: true },
    include: { category: { select: { name: true, slug: true, parent: { select: { name: true, slug: true } } } } },
  });
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(product);
}

// Admin: edit (also used for the quick "out of stock" toggle: { inStock: false })
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;

  const parsed = productPatch.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  try {
    const product = await prisma.product.update({ where: { id }, data: parsed.data });
    return NextResponse.json(product);
  } catch {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
}

// Admin: soft delete (hides product; old orders keep their snapshot)
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;

  try {
    await prisma.product.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
}