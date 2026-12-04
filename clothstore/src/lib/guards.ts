import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Usage:
//   const g = await requireAdmin();
//   if ("error" in g) return g.error;
//   g.user.id ...

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "Please log in" }, { status: 401 }) } as const;
  }
  return { user: session.user } as const;
}

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "Please log in" }, { status: 401 }) } as const;
  }
  if (session.user.role !== "ADMIN") {
    return { error: NextResponse.json({ error: "Admins only" }, { status: 403 }) } as const;
  }
  return { user: session.user } as const;
}