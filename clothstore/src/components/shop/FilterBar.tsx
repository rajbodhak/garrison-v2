"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

const SIZES = ["S", "M", "L", "XL", "XXL", "Free"];

// Filters apply as soon as an option is picked (no Apply button).
export default function FilterBar({
  basePath,
  q,
  size,
  sort,
  total,
}: {
  basePath: string;
  q?: string;
  size?: string;
  sort?: string;
  total: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [sizeValue, setSizeValue] = useState(size ?? "");
  const [sortValue, setSortValue] = useState(sort ?? "");

  // keep the dropdowns in sync if the URL changes (e.g. browser back button)
  useEffect(() => setSizeValue(size ?? ""), [size]);
  useEffect(() => setSortValue(sort ?? ""), [sort]);

  function go(nextSize: string, nextSort: string) {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (nextSize) sp.set("size", nextSize);
    if (nextSort) sp.set("sort", nextSort);
    const qs = sp.toString();
    // going to page 1 is automatic, because "page" is not kept
    startTransition(() => router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false }));
  }

  // text-base (16px) stops iPhones from zooming in when a field is tapped
  const select = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";

  return (
    <div className="mb-5">
      <div className="grid grid-cols-2 gap-2 md:flex md:items-center">
        <select
          value={sizeValue}
          onChange={(e) => {
            setSizeValue(e.target.value);
            go(e.target.value, sortValue);
          }}
          className={`${select} md:w-40`}
          aria-label="Size"
        >
          <option value="">All sizes</option>
          {SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={sortValue}
          onChange={(e) => {
            setSortValue(e.target.value);
            go(sizeValue, e.target.value);
          }}
          className={`${select} md:w-52`}
          aria-label="Sort"
        >
          <option value="">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>
      <p className="mt-2 text-sm text-soft">{pending ? "Updating…" : `${total} items`}</p>
    </div>
  );
}