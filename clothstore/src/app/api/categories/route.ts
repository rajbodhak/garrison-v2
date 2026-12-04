import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { categoryInput } from "@/lib/validators";
import { slugify } from "@/lib/utils";

// Public: category tree (Men/Women/Kids -> subcategories)
export async function GET() {
  const tree = await prisma.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: { children: { orderBy: { name: "asc" } } },
  });
  return NextResponse.json(tree);
}

// Admin: add a category / subcategory
export async function POST(req: NextRequest) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;

  const parsed = categoryInput.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { name, parentId, sortOrder } = parsed.data;

  let slug = slugify(name);
  if (parentId) {
    const parent = await prisma.category.findUnique({ where: { id: parentId } });
    if (!parent) return NextResponse.json({ error: "Parent not found" }, { status: 400 });
    slug = `${parent.slug}-${slug}`;
  }
  if (await prisma.category.findUnique({ where: { slug } })) {
    return NextResponse.json({ error: "Category already exists" }, { status: 409 });
  }

  const cat = await prisma.category.create({
    data: { name, slug, parentId: parentId ?? null, sortOrder: sortOrder ?? 0 },
  });
  return NextResponse.json(cat, { status: 201 });
}