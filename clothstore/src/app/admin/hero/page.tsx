"use client";

import { useEffect, useState } from "react";
import { uploadImage } from "@/lib/upload";

type Item = { id: string; url: string };

const MAX = 4;

export default function AdminHero() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/admin/hero");
    setItems(res.ok ? await res.json() : []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setBusy(true);
    try {
      let count = items.length;
      for (const f of Array.from(files)) {
        if (count >= MAX) break;
        const url = await uploadImage(f); // converts to WebP, then uploads
        const res = await fetch("/api/admin/hero", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(typeof d.error === "string" ? d.error : "Could not save the photo");
        }
        count++;
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Remove this photo from the home banner?")) return;
    const res = await fetch(`/api/admin/hero/${id}`, { method: "DELETE" });
    if (res.ok) setItems((prev) => prev.filter((i) => i.id !== id));
    else alert("Could not remove. Please try again.");
  }

  return (
    <div>
      <h1 className="text-xl font-semibold">Home banner photos</h1>
      <p className="mt-1 text-sm text-gray-600">
        These photos slide on the home page banner (up to {MAX}). Use clear, bright photos, roughly square or
        portrait, with the clothes in the upper part of the picture. If you add none, the banner uses your newest
        product photos automatically.
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-gray-500">Loading…</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {items.map((i, idx) => (
            <div key={i.id} className="relative overflow-hidden rounded-xl border bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.url} alt="" className="aspect-square w-full object-cover object-top" />
              <span className="absolute left-2 top-2 rounded-full bg-black px-2 py-0.5 text-xs text-white">{idx + 1}</span>
              <button onClick={() => remove(i.id)} className="w-full border-t py-3 text-sm text-red-700">
                Remove
              </button>
            </div>
          ))}

          {items.length < MAX && (
            <label className="flex aspect-square cursor-pointer items-center justify-center rounded-xl border-2 border-dashed bg-white p-3 text-center text-sm text-gray-500">
              {busy ? "Uploading…" : `+ Add photo (${items.length}/${MAX})`}
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={busy}
                onChange={(e) => {
                  onFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      )}

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}