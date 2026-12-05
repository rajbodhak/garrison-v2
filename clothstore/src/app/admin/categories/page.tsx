"use client";

import { useEffect, useState } from "react";

type Category = { id: string; name: string; children: { id: string; name: string }[] };

const input = "w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-base";

export default function AdminCategories() {
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/categories");
    setCats(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function add() {
    setError("");
    if (name.trim().length < 2) return setError("Enter a category name");
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), parentId: parentId || null }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(typeof data.error === "string" ? data.error : "Could not add category");
    setName("");
    load();
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold">Categories</h1>

      <div className="mb-6 space-y-3 rounded-xl border bg-white p-4">
        <p className="text-sm font-medium">Add a category</p>
        <input className={input} placeholder="Name (e.g. Jackets)" value={name} onChange={(e) => setName(e.target.value)} />
        <select className={input} value={parentId} onChange={(e) => setParentId(e.target.value)}>
          <option value="">Main category (top level)</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              Inside {c.name}
            </option>
          ))}
        </select>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button onClick={add} className="w-full rounded-lg bg-black py-3 text-white">
          Add
        </button>
      </div>

      <div className="space-y-3">
        {cats.map((c) => (
          <div key={c.id} className="rounded-xl border bg-white p-4">
            <p className="font-semibold">{c.name}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {c.children.map((s) => (
                <span key={s.id} className="rounded-full bg-gray-100 px-3 py-1.5 text-sm">
                  {s.name}
                </span>
              ))}
              {c.children.length === 0 && <span className="text-sm text-gray-500">No subcategories yet</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}