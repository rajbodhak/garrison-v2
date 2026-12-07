import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { requireAdmin } from "@/lib/guards";
import { productInput } from "@/lib/validators";
import { slugify } from "@/lib/utils";

// GET /api/products?category=men-shirts&q=cotton&size=M&minPrice=200&maxPrice=1500&page=1
// Admin can add &all=1 to include hidden products.
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1));
  const pageSize = Math.min(60, Math.max(1, Number(sp.get("pageSize") ?? 24)));
  const q = sp.get("q")?.trim();
  const categorySlug = sp.get("category");
  const size = sp.get("size");
  const minPrice = sp.get("minPrice");
  const maxPrice = sp.get("maxPrice");

  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";

  const where: Prisma.ProductWhereInput = {};
  if (!(isAdmin && sp.get("all") === "1")) where.isActive = true;

  if (categorySlug) {
    const cat = await prisma.category.findUnique({
      where: { slug: categorySlug },
      include: { children: { select: { id: true } } },
    });
    if (!cat) return NextResponse.json({ items: [], total: 0, page, pageSize });
    where.categoryId = { in: [cat.id, ...cat.children.map((c) => c.id)] };
  }
  if (q) where.name = { contains: q, mode: "insensitive" };
  if (size) where.sizes = { has: size };
  if (minPrice || maxPrice) {
    where.price = {
      ...(minPrice ? { gte: Number(minPrice) } : {}),
      ...(maxPrice ? { lte: Number(maxPrice) } : {}),
    };
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { category: { select: { name: true, slug: true } } },
    }),
    prisma.product.count({ where }),
  ]);

  return NextResponse.json({ items, total, page, pageSize });
}

// Admin: create product
export async function POST(req: NextRequest) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;

  const parsed = productInput.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;

  const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
  if (!category) return NextResponse.json({ error: "Category not found" }, { status: 400 });

  let slug = slugify(data.name);
  if (await prisma.product.findUnique({ where: { slug } })) {
    slug += "-" + Date.now().toString(36).slice(-4);
  }

  const product = await prisma.product.create({ data: { ...data, slug, inStock: data.stock > 0 } });
  revalidatePath("/");
  revalidatePath("/product/[slug]", "page");
  return NextResponse.json(product, { status: 201 });
}