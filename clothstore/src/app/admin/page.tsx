"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Stats = {
  pending: number;
  ordersToday: number;
  salesMonth: number;
  toCollect: number;
  customers: number;
  products: { active: number; outOfStock: number; hidden: number };
  recentPending: { id: string; code: string; customerName: string; totalAmount: number; createdAt: string }[];
};

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Card({ label, value, href, alert }: { label: string; value: string | number; href?: string; alert?: boolean }) {
  const body = (
    <div className={`h-full rounded-xl border p-4 ${alert ? "border-red-300 bg-red-50" : "bg-white"}`}>
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${alert ? "text-red-700" : ""}`}>{value}</p>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default function AdminDashboard() {
  const [s, setS] = useState<Stats | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then(async (r) => (r.ok ? setS(await r.json()) : setError(true)))
      .catch(() => setError(true));
  }, []);

  if (error) return <p className="text-red-700">Could not load the dashboard. Please refresh.</p>;
  if (!s) return <p className="text-sm text-gray-500">Loading…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Dashboard</h1>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Orders to confirm" value={s.pending} href="/admin/orders" alert={s.pending > 0} />
        <Card label="Orders today" value={s.ordersToday} href="/admin/orders" />
        <Card label="Sales this month" value={rupees(s.salesMonth)} />
        <Card label="Money still to collect" value={rupees(s.toCollect)} href="/admin/orders" />
        <Card label="Customers" value={s.customers} href="/admin/users" />
        <Card label="Products on sale" value={s.products.active} href="/admin/products" />
        <Card label="Out of stock" value={s.products.outOfStock} href="/admin/products" alert={s.products.outOfStock > 0} />
        <Card label="Hidden products" value={s.products.hidden} href="/admin/products" />
      </div>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Waiting for your confirmation</h2>
          <Link href="/admin/orders" className="text-sm underline">
            See all orders
          </Link>
        </div>
        {s.recentPending.length === 0 ? (
          <p className="rounded-xl border bg-white p-4 text-sm text-gray-500">No orders are waiting. All done!</p>
        ) : (
          <ul className="space-y-2">
            {s.recentPending.map((o) => (
              <li key={o.id}>
                <Link href="/admin/orders" className="flex items-center justify-between gap-3 rounded-xl border bg-white p-4">
                  <div className="min-w-0">
                    <p className="font-medium">{o.code}</p>
                    <p className="truncate text-sm text-gray-500">
                      {o.customerName} · {new Date(o.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <span className="font-semibold">{rupees(o.totalAmount)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <Link href="/admin/products/new" className="rounded-lg bg-black px-4 py-3 text-sm text-white">
          + Add product
        </Link>
        <Link href="/admin/orders" className="rounded-lg border bg-white px-4 py-3 text-sm">
          View orders
        </Link>
        <Link href="/" className="rounded-lg border bg-white px-4 py-3 text-sm">
          View shop
        </Link>
      </div>
    </div>
  );
}