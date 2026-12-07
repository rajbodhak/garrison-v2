"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { useCart } from "@/store/cart";

const input = "h-12 w-full rounded-lg border border-line bg-surface px-3 text-base";

type Placed = { code: string; totalAmount: number; whatsappUrl: string };

function readError(d: { error?: unknown }): string {
  const e = d.error;
  if (typeof e === "string") return e;
  if (e && typeof e === "object" && "fieldErrors" in e) {
    const fe = (e as { fieldErrors: Record<string, string[]> }).fieldErrors;
    const first = Object.values(fe).flat()[0];
    if (first) return first;
  }
  return "Something went wrong. Please try again.";
}

export default function CartPage() {
  const { items, setQty, remove, clear } = useCart();
  const [mounted, setMounted] = useState(false);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState<Placed | null>(null);

  useEffect(() => {
    setMounted(true);
    (async () => {
      try {
        const s = await (await fetch("/api/auth/session")).json();
        if (!s?.user) return setLoggedIn(false);
        setLoggedIn(true);
        setName((n) => n || s.user.name || "");
        // prefill phone from the last order
        const res = await fetch("/api/orders");
        if (res.ok) {
          const orders = await res.json();
          if (orders[0]) setPhone((p) => p || orders[0].customerPhone);
        }
      } catch {
        setLoggedIn(false);
      }
    })();
  }, []);

  const total = items.reduce((n, i) => n + i.price * i.qty, 0);

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim(),
          customerPhone: phone.trim(),
          note: note.trim() || undefined,
          items: items.map((i) => ({ productId: i.productId, size: i.size, qty: i.qty })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(readError(data));
      clear();
      setPlaced({ code: data.code, totalAmount: data.totalAmount, whatsappUrl: data.whatsappUrl });
    } catch {
      setError("Network problem. Please check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (placed) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-6 text-center">
        <p className="font-heading text-2xl">Order {placed.code} created</p>
        <p className="text-soft">
          Total ₹{placed.totalAmount.toLocaleString("en-IN")}. One last step: send your order to the shop on
          WhatsApp so they can confirm it and arrange payment.
        </p>
        <a
          href={placed.whatsappUrl}
          className="flex h-12 items-center justify-center rounded-lg bg-accent text-white"
        >
          Send on WhatsApp
        </a>
        <Link href="/orders" className="block py-2 underline">
          View my orders
        </Link>
      </div>
    );
  }

  if (!mounted) return <p className="py-10 text-center text-soft">Loading…</p>;

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="font-heading text-2xl">Your cart is empty</p>
        <Link href="/" className="mt-4 inline-block rounded-lg bg-black px-6 py-3 text-white">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 font-heading text-3xl">Your cart</h1>

      <ul className="divide-y divide-line">
        {items.map((i) => (
          <li key={`${i.productId}-${i.size}`} className="flex gap-3 py-4">
            <Link href={`/product/${i.slug}`} className="relative h-28 w-20 flex-none overflow-hidden rounded-lg bg-line">
              {i.image && <Image src={i.image} alt={i.name} fill sizes="80px" className="object-cover" />}
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/product/${i.slug}`} className="block truncate font-medium">
                {i.name}
              </Link>
              <p className="text-sm text-soft">Size: {i.size}</p>
              <p className="mt-1">₹{i.price.toLocaleString("en-IN")}</p>
              {i.stock !== undefined && i.qty >= Math.min(20, i.stock) && (
                <p className="text-xs text-accent">Only {i.stock} available</p>
              )}
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={() => setQty(i.productId, i.size, i.qty - 1)}
                  className="h-10 w-10 rounded-lg border border-line bg-surface"
                  aria-label="Less"
                >
                  −
                </button>
                <span className="w-6 text-center">{i.qty}</span>
                <button
                  onClick={() => setQty(i.productId, i.size, i.qty + 1)}
                  className="h-10 w-10 rounded-lg border border-line bg-surface"
                  aria-label="More"
                >
                  +
                </button>
                <button onClick={() => remove(i.productId, i.size)} className="ml-auto px-2 py-2 text-sm text-accent">
                  Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between border-t border-line py-4 text-lg">
        <span>Total</span>
        <span className="font-semibold">₹{total.toLocaleString("en-IN")}</span>
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        {loggedIn === null ? (
          <p className="text-sm text-soft">Loading…</p>
        ) : !loggedIn ? (
          <div className="space-y-3 text-center">
            <p>Please sign in so we can keep track of your order.</p>
            <button
              onClick={() => signIn("google", { callbackUrl: "/cart" })}
              className="h-12 w-full rounded-lg bg-black text-white"
            >
              Sign in with Google
            </button>
            <p className="text-xs text-soft">Your cart will be waiting for you after sign in.</p>
          </div>
        ) : (
          <form onSubmit={placeOrder} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Your name</label>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} autoComplete="name" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Mobile number</label>
              <input
                className={input}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit number"
                required
                autoComplete="tel"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Note (optional)</label>
              <textarea className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-base" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>

            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-accent">{error}</p>}

            <button disabled={busy} className="h-12 w-full rounded-lg bg-black text-white disabled:opacity-50">
              {busy ? "Placing order…" : "Place order"}
            </button>
            <p className="text-center text-xs text-soft">
              No online payment. You will confirm and pay with the shop on WhatsApp.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}