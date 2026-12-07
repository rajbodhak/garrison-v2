"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { uploadImage } from "@/lib/upload";

type Category = { id: string; name: string; children: { id: string; name: string }[] };

export type ProductData = {
  id?: string;
  name: string;
  description?: string | null;
  price: number;
  mrp?: number | null;
  categoryId: string;
  images: string[];
  sizes: string[];
  stock: number;
};

const PRESET_SIZES = ["S", "M", "L", "XL", "XXL", "Free"];
const input = "w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-base";

export default function ProductForm({ initial }: { initial?: ProductData }) {
  const router = useRouter();
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [mrp, setMrp] = useState(initial?.mrp ? String(initial.mrp) : "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [sizes, setSizes] = useState<string[]>(initial?.sizes ?? []);
  const [customSize, setCustomSize] = useState("");
  const [stock, setStock] = useState(initial ? String(initial.stock) : "1");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then(setCats)
      .catch(() => setError("Could not load categories"));
  }, []);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setUploading(true);
    try {
      const picked = Array.from(files).slice(0, Math.max(0, 8 - images.length));
      for (const f of picked) {
        const url = await uploadImage(f); // converts to WebP, then uploads
        setImages((prev) => [...prev, url]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const toggleSize = (s: string) =>
    setSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  function addCustomSize() {
    const s = customSize.trim();
    if (s && !sizes.includes(s)) setSizes((prev) => [...prev, s]);
    setCustomSize("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!categoryId) return setError("Please choose a category");
    if (images.length === 0) return setError("Please add at least one photo");

    setSaving(true);
    const body = {
      name: name.trim(),
      description: description?.trim() || null,
      price: Number(price),
      mrp: mrp ? Number(mrp) : null,
      categoryId,
      images,
      sizes,
      stock: Math.max(0, Math.floor(Number(stock) || 0)),
    };
    const res = await fetch(initial?.id ? `/api/products/${initial.id}` : "/api/products", {
      method: initial?.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(typeof data.error === "string" ? data.error : "Please check all fields (name and price are required)");
      setSaving(false);
      return;
    }
    router.push("/admin/products");
  }

  // sizes shown = presets + any custom ones already chosen
  const sizeOptions = [...PRESET_SIZES, ...sizes.filter((s) => !PRESET_SIZES.includes(s))];

  return (
    <form onSubmit={submit} className="space-y-5 rounded-xl border bg-white p-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Photos (up to 8)</label>
        <div className="flex flex-wrap gap-2">
          {images.map((url) => (
            <div key={url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-20 w-20 rounded-lg object-cover" />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((u) => u !== url))}
                className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-black text-xs text-white"
                aria-label="Remove photo"
              >
                ✕
              </button>
            </div>
          ))}
          {images.length < 8 && (
            <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed text-center text-xs text-gray-500">
              {uploading ? "Uploading…" : "+ Add photo"}
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  onFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Product name</label>
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium">Price (₹)</label>
          <input className={input} type="number" inputMode="numeric" min={1} value={price} onChange={(e) => setPrice(e.target.value)} required />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Old price (optional)</label>
          <input className={input} type="number" inputMode="numeric" min={1} value={mrp} onChange={(e) => setMrp(e.target.value)} />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Category</label>
        <select className={input} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
          <option value="">Choose…</option>
          {cats.map((c) => (
            <optgroup key={c.id} label={c.name}>
              {c.children.map((s) => (
                <option key={s.id} value={s.id}>
                  {c.name} → {s.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Sizes</label>
        <div className="flex flex-wrap gap-2">
          {sizeOptions.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => toggleSize(s)}
              className={`rounded-full border px-4 py-2 text-sm ${sizes.includes(s) ? "border-black bg-black text-white" : "bg-white"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input
            className={input}
            placeholder="Other size (e.g. 4-5Y)"
            value={customSize}
            onChange={(e) => setCustomSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomSize();
              }
            }}
          />
          <button type="button" onClick={addCustomSize} className="rounded-lg border px-4">
            Add
          </button>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Description (optional)</label>
        <textarea className={input} rows={3} value={description ?? ""} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Quantity in stock</label>
        <input
          className={input}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          required
        />
        <p className="mt-1 text-xs text-gray-500">
          For a one-of-a-kind item keep 1. Use 0 for sold out. It goes down automatically when customers order.
        </p>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={saving || uploading}
        className="w-full rounded-lg bg-black py-4 text-base font-medium text-white disabled:opacity-50"
      >
        {saving ? "Saving…" : initial?.id ? "Save changes" : "Add product"}
      </button>
    </form>
  );
}