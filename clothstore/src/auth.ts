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
declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
  }
}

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
      if (user?.id) token.id = user.id;

      if (token.id) {
        let dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: { role: true, email: true },
        });
        // auto-promote emails listed in ADMIN_EMAILS
        if (
          dbUser?.email &&
          adminEmails.includes(dbUser.email.toLowerCase()) &&
          dbUser.role !== "ADMIN"
        ) {
          dbUser = await prisma.user.update({
            where: { id: token.id },
            data: { role: "ADMIN" },
            select: { role: true, email: true },
          });
        }
        token.role = dbUser?.role ?? "CUSTOMER";
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role ?? "CUSTOMER";
      return session;
    },
  },
});