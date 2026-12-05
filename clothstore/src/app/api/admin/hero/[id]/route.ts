import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";

// Admin: remove a banner photo
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;

  try {
    await prisma.heroImage.delete({ where: { id } });
  } catch {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  revalidatePath("/");
  return NextResponse.json({ ok: true });
}