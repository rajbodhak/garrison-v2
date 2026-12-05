import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const PAGE_SIZE = 12;

export type ListParams = { page?: string; size?: string; sort?: string; q?: string };

export async function getProducts(base: Prisma.ProductWhereInput, p: ListParams) {
  const page = Math.max(1, Number(p.page) || 1);
  const where: Prisma.ProductWhereInput = { ...base, isActive: true };
  if (p.size) where.sizes = { has: p.size };
  if (p.q) where.name = { contains: p.q, mode: "insensitive" };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    p.sort === "price_asc" ? { price: "asc" } : p.sort === "price_desc" ? { price: "desc" } : { createdAt: "desc" };

  const [items, total] = await Promise.all([
    prisma.product.findMany({ where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.product.count({ where }),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}