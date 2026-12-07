"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Product = {
  id: string;
  name: string;
  price: number;
  images: string[];
  stock: number;
  isActive: boolean;
  category: { name: string };
};

const PAGE_SIZE = 30;

export default function AdminProducts() {
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams({ all: "1", page: String(page), pageSize: String(PAGE_SIZE) });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
      setLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q, page]);

  async function patch(id: string, body: { stock?: number; isActive?: boolean }) {
    const res = await fetch(`/api/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) setItems((prev) => prev.map((p) => (p.id === id ? { ...p, ...body } : p)));
    else alert("Could not update. Please try again.");
  }

  async function remove(id: string, name: string) {
    if (!confirm(`Delete "${name}" permanently?\n\nThis cannot be undone. Old orders keep their details.`)) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((p) => p.id !== id));
      setTotal((t) => t - 1);
    } else {
      alert("Could not delete. Please try again.");
    }
  }

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Products ({total})</h1>
        <Link href="/admin/products/new" className="rounded-lg bg-black px-4 py-3 text-sm text-white">
          + Add product
        </Link>
      </div>

      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
        placeholder="Search products…"
        className="mb-4 w-full rounded-lg border border-gray-300 px-3 py-3"
      />

      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-gray-500">No products found.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((p) => (
            <li
              key={p.id}
              className={`flex items-center gap-3 rounded-xl border bg-white p-3 ${p.isActive ? "" : "opacity-50"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.images[0] ?? "https://placehold.co/80x80?text=No+photo"}
                alt={p.name}
                className="h-16 w-16 flex-none rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.name}</p>
                <p className="text-sm text-gray-500">
                  {p.category.name} · ₹{p.price.toLocaleString("en-IN")}
                  {!p.isActive && " · Hidden"}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <div
                    className={`flex items-center rounded-full text-xs ${
                      p.stock > 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                    }`}
                  >
                    <button
                      onClick={() => p.stock > 0 && patch(p.id, { stock: p.stock - 1 })}
                      className="h-9 w-9"
                      aria-label="Decrease stock"
                    >
                      −
                    </button>
                    <span className="min-w-20 text-center">{p.stock > 0 ? `${p.stock} in stock` : "Sold out"}</span>
                    <button onClick={() => patch(p.id, { stock: p.stock + 1 })} className="h-9 w-9" aria-label="Increase stock">
                      +
                    </button>
                  </div>
                  <Link href={`/admin/products/${p.id}`} className="rounded-full bg-gray-100 px-3 py-1.5 text-xs">
                    Edit
                  </Link>
                  <button
                    onClick={() => patch(p.id, { isActive: !p.isActive })}
                    className="rounded-full bg-gray-100 px-3 py-1.5 text-xs"
                  >
                    {p.isActive ? "Hide" : "Show"}
                  </button>
                  <button
                    onClick={() => remove(p.id, p.name)}
                    className="rounded-full bg-red-50 px-3 py-1.5 text-xs text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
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