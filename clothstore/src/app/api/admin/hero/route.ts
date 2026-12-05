import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";

const MAX = 4;

const input = z.object({
  url: z
    .string()
    .url()
    .refine((u) => new URL(u).hostname === "res.cloudinary.com", "Photo must be uploaded through the admin panel"),
  alt: z.string().max(120).optional(),
});

// Admin: list home banner photos
export async function GET() {
  const g = await requireAdmin();
  if ("error" in g) return g.error;

  const items = await prisma.heroImage.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json(items);
}

// Admin: add a banner photo (max 4)
export async function POST(req: NextRequest) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;

  const parsed = input.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const count = await prisma.heroImage.count();
  if (count >= MAX) {
    return NextResponse.json({ error: `You can have at most ${MAX} banner photos. Remove one first.` }, { status: 400 });
  }

  const last = await prisma.heroImage.findFirst({ orderBy: { sortOrder: "desc" } });
  const item = await prisma.heroImage.create({
    data: { url: parsed.data.url, alt: parsed.data.alt ?? "", sortOrder: (last?.sortOrder ?? -1) + 1 },
  });

  revalidatePath("/"); // show on the home page right away
  return NextResponse.json(item, { status: 201 });
}