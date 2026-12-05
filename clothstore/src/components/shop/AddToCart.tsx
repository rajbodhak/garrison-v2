"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/store/cart";

type P = {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string | null;
  sizes: string[];
  inStock: boolean;
};

export default function AddToCart({ product }: { product: P }) {
  const add = useCart((s) => s.add);
  const [size, setSize] = useState(product.sizes.length === 1 ? product.sizes[0] : "");
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  if (!product.inStock) {
    return (
      <button disabled className="h-12 w-full rounded-lg bg-line text-soft">
        Out of stock
      </button>
    );
  }

  function handleAdd() {
    if (product.sizes.length > 0 && !size) return setError("Please choose a size");
    setError("");
    add(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.image,
        size: size || "Free",
      },
      qty
    );
    setAdded(true);
  }

  return (
    <div className="space-y-5">
      {product.sizes.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium">Size</p>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setSize(s);
                  setError("");
                  setAdded(false);
                }}
                className={`h-11 min-w-12 rounded-lg border px-4 text-sm ${
                  size === s ? "border-black bg-black text-white" : "border-line bg-surface"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <p className="text-sm font-medium">Quantity</p>
        <button onClick={() => setQty(Math.max(1, qty - 1))} className="h-11 w-11 rounded-lg border border-line bg-surface" aria-label="Less">
          −
        </button>
        <span className="w-6 text-center">{qty}</span>
        <button onClick={() => setQty(Math.min(20, qty + 1))} className="h-11 w-11 rounded-lg border border-line bg-surface" aria-label="More">
          +
        </button>
      </div>

      {/* Sticky bottom bar on phones, normal button on larger screens */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:border-0 md:bg-transparent md:p-0">
        {error && <p className="mb-2 text-sm text-accent">{error}</p>}
        {added && (
          <p className="mb-2 text-sm">
            Added to cart ·{" "}
            <Link href="/cart" className="font-medium text-accent underline">
              View cart
            </Link>
          </p>
        )}
        <button onClick={handleAdd} className="h-12 w-full rounded-lg bg-black text-white">
          Add to cart
        </button>
      </div>
    </div>
  );
}