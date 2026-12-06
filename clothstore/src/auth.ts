import NextAuth, { type DefaultSession } from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

type Role = "CUSTOMER" | "ADMIN";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: Role } & DefaultSession["user"];
  }
}

// The login token carries our own two fields. Typed here with a small local type,
// so the build does not depend on how the auth library exposes its JWT type.
type AppToken = { id?: string; role?: Role };

const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  providers: [Google],
  callbacks: {
    async jwt({ token, user }) {
      const t = token as unknown as AppToken;
      if (user?.id) t.id = user.id;

      if (t.id) {
        let dbUser = await prisma.user.findUnique({
          where: { id: t.id },
          select: { role: true, email: true },
        });
        // auto-promote emails listed in ADMIN_EMAILS
        if (
          dbUser?.email &&
          adminEmails.includes(dbUser.email.toLowerCase()) &&
          dbUser.role !== "ADMIN"
        ) {
          dbUser = await prisma.user.update({
            where: { id: t.id },
            data: { role: "ADMIN" },
            select: { role: true, email: true },
          });
        }
        t.role = dbUser?.role ?? "CUSTOMER";
      }
      return token;
    },
    session({ session, token }) {
      const t = token as unknown as AppToken;
      session.user.id = t.id as string;
      session.user.role = t.role ?? "CUSTOMER";
      return session;
    },
  },
});