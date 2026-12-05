"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, signOut } from "next-auth/react";
import { useCart } from "@/store/cart";
import { shop } from "@/lib/shop";

type User = { name?: string | null; role?: string } | null;

const iconBtn = "flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10";
const svg = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};
const menuItem = "block w-full rounded-md px-3 py-3 text-left hover:bg-line";

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<User>(null);
  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));

  useEffect(() => {
    setMounted(true);
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((s) => setUser(s?.user ?? null))
      .catch(() => {});
  }, []);

  function search(e: FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    router.push(`/search?q=${encodeURIComponent(q.trim())}`);
    setSearchOpen(false);
  }

  const searchInput = (autoFocus = false) => (
    <input
      autoFocus={autoFocus}
      value={q}
      onChange={(e) => setQ(e.target.value)}
      placeholder="Search clothes…"
      className="h-11 w-full rounded-lg border border-white/20 bg-white/10 px-3 text-base text-paper placeholder:text-paper/60"
    />
  );

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-black text-paper">
      <div className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-2">
        <Link href="/" className="mr-auto truncate font-heading text-xl font-semibold md:text-2xl">
          {shop.name}
        </Link>

        <form onSubmit={search} className="mr-2 hidden w-64 md:block">
          {searchInput()}
        </form>

        <button
          className={`${iconBtn} md:hidden`}
          aria-label="Search"
          onClick={() => {
            setSearchOpen(!searchOpen);
            setMenuOpen(false);
          }}
        >
          <svg {...svg}>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>

        <div className="relative">
          <button
            className={iconBtn}
            aria-label="Account"
            onClick={() => {
              setMenuOpen(!menuOpen);
              setSearchOpen(false);
            }}
          >
            <svg {...svg}>
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21a8 8 0 0 1 16 0" />
            </svg>
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-12 z-30 w-52 rounded-lg border border-line bg-surface p-1 text-sm text-ink shadow-lg">
              {user ? (
                <>
                  <p className="px-3 py-2 text-soft">Hi, {user.name?.split(" ")[0] ?? "there"}</p>
                  <Link href="/orders" className={menuItem} onClick={() => setMenuOpen(false)}>
                    My orders
                  </Link>
                  {user.role === "ADMIN" && (
                    <Link href="/admin" className={`${menuItem} text-accent`} onClick={() => setMenuOpen(false)}>
                      Admin panel
                    </Link>
                  )}
                  <button className={menuItem} onClick={() => signOut({ callbackUrl: "/" })}>
                    Sign out
                  </button>
                </>
              ) : (
                <button className={menuItem} onClick={() => signIn("google", { callbackUrl: "/" })}>
                  Sign in with Google
                </button>
              )}
            </div>
          )}
        </div>

        <Link href="/cart" className={`${iconBtn} relative`} aria-label="Cart">
          <svg {...svg}>
            <path d="M5 8h14l-1 12H6L5 8Z" />
            <path d="M9 8a3 3 0 0 1 6 0" />
          </svg>
          {mounted && count > 0 && (
            <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs text-white">
              {count}
            </span>
          )}
        </Link>
      </div>

      {searchOpen && (
        <form onSubmit={search} className="px-4 pb-3 md:hidden">
          {searchInput(true)}
        </form>
      )}

      <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3 text-sm">
        {[
          ["/men", "Men"],
          ["/women", "Women"],
          ["/kids", "Kids"],
          ["/contact", "Find our shop"],
        ].map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="whitespace-nowrap rounded-full border border-white/20 bg-white/5 px-4 py-2.5 hover:bg-white/15"
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}