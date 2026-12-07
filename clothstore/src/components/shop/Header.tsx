"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signIn, signOut } from "next-auth/react";
import { useCart } from "@/store/cart";
import { shop } from "@/lib/shop";

type User = { name?: string | null; role?: string } | null;
type Cat = { id: string; name: string; slug: string; children: { id: string; name: string; slug: string }[] };

// shown in the menu until the real categories have loaded
const FALLBACK: Cat[] = [
  { id: "men", name: "Men", slug: "men", children: [] },
  { id: "women", name: "Women", slug: "women", children: [] },
  { id: "kids", name: "Kids", slug: "kids", children: [] },
];

const iconBtn = "flex h-11 w-11 flex-none items-center justify-center rounded-full hover:bg-white/10";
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
const drawerLink = "flex h-12 items-center border-b border-line px-5 text-base";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User>(null);
  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false); // account dropdown (desktop)
  const [drawerOpen, setDrawerOpen] = useState(false); // slide-in menu (phone)
  const [cats, setCats] = useState<Cat[]>([]);
  const [openCat, setOpenCat] = useState<string | null>(null);
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));

  useEffect(() => {
    setMounted(true);
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((s) => setUser(s?.user ?? null))
      .catch(() => {});
  }, []);

  // close everything when the page changes
  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // load categories the first time the phone menu opens
  useEffect(() => {
    if (!drawerOpen || cats.length > 0) return;
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => Array.isArray(data) && setCats(data))
      .catch(() => {});
  }, [drawerOpen, cats.length]);

  // while the menu is open: stop the page behind it from scrolling, and let Esc close it
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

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

  const navCats = cats.length > 0 ? cats : FALLBACK;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-white/10 bg-black text-paper">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-2 md:px-4">
          {/* phone: menu button on the left, and an empty spacer so the name stays centred */}
          <button className={`${iconBtn} md:hidden`} aria-label="Open menu" onClick={() => setDrawerOpen(true)}>
            <svg {...svg}>
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <span className="w-11 flex-none md:hidden" aria-hidden />

          <Link
            href="/"
            className="min-w-0 flex-1 truncate text-center font-heading text-xl font-semibold md:flex-none md:text-left md:text-2xl"
          >
            {shop.name}
          </Link>

          {/* desktop: links in the bar */}
          <nav className="ml-6 hidden items-center gap-6 text-sm md:flex">
            <Link href="/men" className="hover:opacity-70">Men</Link>
            <Link href="/women" className="hover:opacity-70">Women</Link>
            <Link href="/kids" className="hover:opacity-70">Kids</Link>
            <Link href="/contact" className="text-paper/70 hover:opacity-70">Find our shop</Link>
          </nav>

          <form onSubmit={search} className="ml-auto mr-2 hidden w-64 md:block">
            {searchInput()}
          </form>

          {/* phone: search icon */}
          <button
            className={`${iconBtn} md:hidden`}
            aria-label="Search"
            onClick={() => setSearchOpen(!searchOpen)}
          >
            <svg {...svg}>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>

          {/* desktop: account dropdown (on phones the account is inside the menu) */}
          <div className="relative hidden md:block">
            <button className={iconBtn} aria-label="Account" onClick={() => setMenuOpen(!menuOpen)}>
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
                    <Link href="/orders" className={menuItem}>
                      My orders
                    </Link>
                    {user.role === "ADMIN" && (
                      <Link href="/admin" className={`${menuItem} text-accent`}>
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
      </header>

      {/* ---- phone menu (outside the header, so nothing can cover it) ---- */}
      <div
        onClick={() => setDrawerOpen(false)}
        aria-hidden
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-300 md:hidden ${
          drawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        aria-label="Menu"
        inert={!drawerOpen}
        className={`fixed left-0 top-0 z-50 flex h-dvh w-[85%] max-w-sm flex-col bg-paper text-ink shadow-xl transition-transform duration-300 md:hidden ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 flex-none items-center justify-between border-b border-line pl-5 pr-2">
          <span className="truncate font-heading text-xl font-semibold">{shop.name}</span>
          <button className="flex h-11 w-11 items-center justify-center rounded-full" aria-label="Close menu" onClick={() => setDrawerOpen(false)}>
            <svg {...svg}>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto">
          {navCats.map((c) => {
            const open = openCat === c.slug;
            return (
              <div key={c.id} className="border-b border-line">
                <div className="flex items-center">
                  <Link href={`/${c.slug}`} className="flex h-14 flex-1 items-center px-5 font-heading text-xl">
                    {c.name}
                  </Link>
                  {c.children.length > 0 && (
                    <button
                      onClick={() => setOpenCat(open ? null : c.slug)}
                      className="flex h-14 w-14 items-center justify-center"
                      aria-label={`Show ${c.name} categories`}
                      aria-expanded={open}
                    >
                      <svg {...svg} className={`transition-transform ${open ? "rotate-180" : ""}`}>
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                  )}
                </div>
                {open && (
                  <div className="bg-surface pb-2">
                    <Link href={`/${c.slug}`} className="flex h-12 items-center px-8 text-base text-soft">
                      All {c.name}
                    </Link>
                    {c.children.map((s) => (
                      <Link
                        key={s.id}
                        href={`/${c.slug}/${s.slug.slice(c.slug.length + 1)}`}
                        className="flex h-12 items-center px-8 text-base"
                      >
                        {s.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <Link href="/orders" className={drawerLink}>
            My orders
          </Link>
          <Link href="/contact" className={drawerLink}>
            Find our shop
          </Link>
          <a href={`https://wa.me/${shop.whatsapp}`} target="_blank" rel="noreferrer" className={drawerLink}>
            Chat on WhatsApp
          </a>
        </nav>

        <div className="flex-none border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {user ? (
            <div className="space-y-2">
              <p className="text-sm text-soft">Signed in as {user.name ?? "customer"}</p>
              {user.role === "ADMIN" && (
                <Link href="/admin" className="flex h-12 items-center justify-center rounded-lg border border-accent text-accent">
                  Admin panel
                </Link>
              )}
              <button onClick={() => signOut({ callbackUrl: "/" })} className="h-12 w-full rounded-lg border border-line bg-surface">
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={() => signIn("google", { callbackUrl: pathname || "/" })}
              className="h-12 w-full rounded-lg bg-black text-white"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </aside>
    </>
  );
}