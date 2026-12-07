"use client";

import { useEffect, useState } from "react";

type User = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
  createdAt: string;
  orders: number;
  spent: number;
  lastOrderAt: string | null;
};

const PAGE_SIZE = 20;
const date = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function AdminUsers() {
  const [items, setItems] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page) });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/admin/users?${params}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
      }
      setLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q, page]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Customers ({total})</h1>

      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
        placeholder="Search by name, email or phone…"
        className="mb-4 w-full rounded-lg border border-gray-300 px-3 py-3 text-base"
      />

      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-gray-500">No customers found.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((u) => (
            <li key={u.id} className="rounded-xl border bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {u.name ?? "No name"}
                    {u.role === "ADMIN" && (
                      <span className="ml-2 rounded-full bg-black px-2 py-0.5 text-xs text-white">Admin</span>
                    )}
                  </p>
                  <p className="truncate text-sm text-gray-500">{u.email}</p>
                </div>
                <p className="flex-none text-xs text-gray-500">Joined {date(u.createdAt)}</p>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-lg bg-gray-50 p-2">
                  <p className="text-xs text-gray-500">Orders</p>
                  <p className="font-semibold">{u.orders}</p>
                </div>
                <div className="rounded-lg bg-gray-50 p-2">
                  <p className="text-xs text-gray-500">Spent</p>
                  <p className="font-semibold">₹{u.spent.toLocaleString("en-IN")}</p>
                </div>
                <div className="rounded-lg bg-gray-50 p-2">
                  <p className="text-xs text-gray-500">Last order</p>
                  <p className="font-semibold">{u.lastOrderAt ? date(u.lastOrderAt) : "—"}</p>
                </div>
              </div>

              {u.phone && (
                <div className="mt-3 flex gap-2">
                  <a href={`tel:${u.phone}`} className="flex h-11 flex-1 items-center justify-center rounded-lg border text-sm">
                    Call {u.phone}
                  </a>
                  <a
                    href={`https://wa.me/91${u.phone}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-11 flex-1 items-center justify-center rounded-lg bg-black text-sm text-white"
                  >
                    WhatsApp
                  </a>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">
            Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </div>
  );
}