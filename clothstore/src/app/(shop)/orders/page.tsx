"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { shop } from "@/lib/shop";

type Order = {
  id: string;
  code: string;
  status: "PENDING" | "CONFIRMED" | "DELIVERED" | "CANCELLED";
  paymentStatus: "UNPAID" | "COD" | "PAID";
  totalAmount: number;
  createdAt: string;
  items: { id: string; name: string; size: string; qty: number; price: number }[];
};

const statusLabel = {
  PENDING: "Waiting for confirmation",
  CONFIRMED: "Confirmed",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
const statusStyle = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-200 text-gray-600",
};
const payLabel = { UNPAID: "Payment pending", COD: "Pay on delivery", PAID: "Paid" };
const payStyle = { UNPAID: "bg-red-100 text-red-800", COD: "bg-orange-100 text-orange-800", PAID: "bg-green-100 text-green-800" };

export default function MyOrdersPage() {
  const [state, setState] = useState<"loading" | "login" | "ready" | "error">("loading");
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    fetch("/api/orders")
      .then(async (r) => {
        if (r.status === 401) return setState("login");
        if (!r.ok) return setState("error");
        setOrders(await r.json());
        setState("ready");
      })
      .catch(() => setState("error"));
  }, []);

  if (state === "loading") return <p className="py-10 text-center text-soft">Loading…</p>;

  if (state === "login") {
    return (
      <div className="mx-auto max-w-sm py-12 text-center">
        <p className="mb-4">Sign in to see your orders.</p>
        <button onClick={() => signIn("google", { callbackUrl: "/orders" })} className="h-12 w-full rounded-lg bg-black text-white">
          Sign in with Google
        </button>
      </div>
    );
  }

  if (state === "error") return <p className="py-10 text-center text-accent">Could not load orders. Please try again.</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 font-heading text-3xl">My orders</h1>

      {orders.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-soft">You have not placed any orders yet.</p>
          <Link href="/" className="mt-4 inline-block rounded-lg bg-black px-6 py-3 text-white">
            Start shopping
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{o.code}</p>
                <p className="text-xs text-soft">{new Date(o.createdAt).toLocaleDateString("en-IN")}</p>
              </div>

              <div className="mt-2 flex flex-wrap gap-2">
                <span className={`rounded-full px-3 py-1 text-xs ${statusStyle[o.status]}`}>{statusLabel[o.status]}</span>
                {o.status !== "CANCELLED" && (
                  <span className={`rounded-full px-3 py-1 text-xs ${payStyle[o.paymentStatus]}`}>
                    {payLabel[o.paymentStatus]}
                  </span>
                )}
              </div>

              <ul className="mt-3 space-y-1 text-sm">
                {o.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-3">
                    <span>
                      {i.name} ({i.size}) × {i.qty}
                    </span>
                    <span>₹{(i.price * i.qty).toLocaleString("en-IN")}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-right font-semibold">Total ₹{o.totalAmount.toLocaleString("en-IN")}</p>

              {o.status === "PENDING" && (
                <a
                  href={`https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(`Hi, about my order ${o.code}`)}`}
                  className="mt-3 flex h-11 items-center justify-center rounded-lg border border-accent text-sm text-accent"
                >
                  Message the shop on WhatsApp
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}