"use client";

import { useCallback, useEffect, useState } from "react";

type Status = "PENDING" | "CONFIRMED" | "DELIVERED" | "CANCELLED";
type Pay = "UNPAID" | "COD" | "PAID";

type Order = {
  id: string;
  code: string;
  status: Status;
  paymentStatus: Pay;
  totalAmount: number;
  customerName: string;
  customerPhone: string;
  note: string | null;
  createdAt: string;
  items: { id: string; name: string; size: string; qty: number; price: number }[];
};

const TABS: { key: Status | "ALL"; label: string }[] = [
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
  { key: "ALL", label: "All" },
];

const statusStyle: Record<Status, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-200 text-gray-600",
};

const PAYMENTS: { key: Pay; label: string }[] = [
  { key: "UNPAID", label: "Unpaid" },
  { key: "COD", label: "Pay on delivery" },
  { key: "PAID", label: "Paid" },
];

const PAGE_SIZE = 20;

export default function AdminOrders() {
  const [tab, setTab] = useState<Status | "ALL">("PENDING");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page) });
    if (tab !== "ALL") params.set("status", tab);
    const res = await fetch(`/api/admin/orders?${params}`);
    const data = await res.json();
    setOrders(data.items ?? []);
    setTotal(data.total ?? 0);
    setPending(data.pendingCount ?? 0);
    setLoading(false);
  }, [tab, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function update(id: string, body: { status?: Status; paymentStatus?: Pay }) {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      alert(typeof d.error === "string" ? d.error : "Could not update. Please try again.");
      return;
    }
    load();
  }

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Orders</h1>

      <div className="mb-4 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setTab(t.key);
              setPage(1);
            }}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${
              tab === t.key ? "bg-black text-white" : "bg-white border"
            }`}
          >
            {t.label}
            {t.key === "PENDING" && pending > 0 ? ` (${pending})` : ""}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="text-sm text-gray-500">No orders here.</p>
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="rounded-xl border bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{o.code}</p>
                <span className={`rounded-full px-3 py-1 text-xs ${statusStyle[o.status]}`}>{o.status}</span>
              </div>
              <p className="text-xs text-gray-500">{new Date(o.createdAt).toLocaleString("en-IN")}</p>

              <p className="mt-3 text-sm">
                {o.customerName} ·{" "}
                <a className="underline" href={`https://wa.me/91${o.customerPhone}`} target="_blank" rel="noreferrer">
                  {o.customerPhone} (WhatsApp)
                </a>
              </p>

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
              {o.note && <p className="mt-2 text-sm text-gray-600">Note: {o.note}</p>}
              <p className="mt-3 text-right font-semibold">Total ₹{o.totalAmount.toLocaleString("en-IN")}</p>

              {/* Payment: separate from order progress */}
              {o.status !== "CANCELLED" && (
                <div className="mt-3">
                  <p className="mb-1 text-xs font-medium text-gray-500">Payment</p>
                  <div className="flex flex-wrap gap-2">
                    {PAYMENTS.map((p) => (
                      <button
                        key={p.key}
                        onClick={() => o.paymentStatus !== p.key && update(o.id, { paymentStatus: p.key })}
                        className={`rounded-full border px-4 py-2 text-sm ${
                          o.paymentStatus === p.key ? "border-black bg-black text-white" : "bg-white"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Order progress */}
              <div className="mt-3 flex flex-wrap gap-2">
                {o.status === "PENDING" && (
                  <button onClick={() => update(o.id, { status: "CONFIRMED" })} className="rounded-lg bg-black px-4 py-3 text-sm text-white">
                    Confirm order
                  </button>
                )}
                {o.status === "CONFIRMED" && (
                  <button onClick={() => update(o.id, { status: "DELIVERED" })} className="rounded-lg bg-green-700 px-4 py-3 text-sm text-white">
                    Mark delivered
                  </button>
                )}
                {(o.status === "PENDING" || o.status === "CONFIRMED") && (
                  <button
                    onClick={() => confirm(`Cancel ${o.code}?`) && update(o.id, { status: "CANCELLED" })}
                    className="rounded-lg border px-4 py-3 text-sm text-red-700"
                  >
                    Cancel order
                  </button>
                )}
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