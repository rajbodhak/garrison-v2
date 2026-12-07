"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type State = "loading" | "admin" | "denied";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/users", label: "Customers" },
  { href: "/admin/hero", label: "Home banner" },
];

// NOTE: this only hides the UI. The real protection is requireAdmin() in the API routes.
export default function AdminLayout({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>("loading");
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((s) => setState(s?.user?.role === "ADMIN" ? "admin" : "denied"))
      .catch(() => setState("denied"));
  }, []);

  if (state === "loading") {
    return <p className="p-6 text-sm text-gray-500">Loading…</p>;
  }

  if (state === "denied") {
    return (
      <div className="mx-auto max-w-sm p-6 text-center">
        <p className="mb-4 text-gray-700">Admin access only. Please sign in with the shop owner account.</p>
        <a
          href="/api/auth/signin?callbackUrl=/admin"
          className="inline-block rounded-lg bg-black px-5 py-3 text-white"
        >
          Sign in
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 border-b bg-white">
        <nav className="mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto p-3">
          <span className="mr-2 whitespace-nowrap font-semibold">Shop Admin</span>
          <Link
            href="/"
            className="whitespace-nowrap rounded-full border border-gray-300 px-4 py-2 text-sm"
          >
            ← View shop
          </Link>
          {links.map((l) => {
            // "/admin" must match exactly, otherwise it would be highlighted on every admin page
            const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${
                  active ? "bg-black text-white" : "bg-gray-100 text-gray-800"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl p-4">{children}</main>
    </div>
  );
}