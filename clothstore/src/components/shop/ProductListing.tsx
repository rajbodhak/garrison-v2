import Link from "next/link";
import type { ListParams } from "@/lib/catalog";
import ProductCard, { type CardProduct } from "./ProductCard";

const SIZES = ["S", "M", "L", "XL", "XXL", "Free"];

function href(basePath: string, params: ListParams, page: number) {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.size) sp.set("size", params.size);
  if (params.sort) sp.set("sort", params.sort);
  if (page > 1) sp.set("page", String(page));
  const s = sp.toString();
  return s ? `${basePath}?${s}` : basePath;
}

export default function ProductListing({
  basePath,
  result,
  params,
}: {
  basePath: string;
  result: { items: CardProduct[]; total: number; page: number; pages: number };
  params: ListParams;
}) {
  // text-base (16px) stops iPhones from zooming in when a field is tapped
  const select = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-base";
  return (
    <div>
      <form action={basePath} method="get" className="mb-5 grid grid-cols-2 gap-2 md:flex md:items-center">
        {params.q && <input type="hidden" name="q" value={params.q} />}
        <select name="size" defaultValue={params.size ?? ""} className={`${select} md:w-40`} aria-label="Size">
          <option value="">All sizes</option>
          {SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select name="sort" defaultValue={params.sort ?? ""} className={`${select} md:w-52`} aria-label="Sort">
          <option value="">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <button className="col-span-2 h-11 rounded-lg bg-black px-5 text-sm text-white md:col-span-1">Apply</button>
        <span className="col-span-2 text-sm text-soft md:ml-auto">{result.total} items</span>
      </form>

      {result.items.length === 0 ? (
        <p className="py-16 text-center text-soft">No products found.</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
          {result.items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {result.pages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4 text-sm">
          {result.page > 1 && (
            <Link className="rounded-lg border border-line px-5 py-3" href={href(basePath, params, result.page - 1)}>
              Previous
            </Link>
          )}
          <span>
            {result.page} / {result.pages}
          </span>
          {result.page < result.pages && (
            <Link className="rounded-lg border border-line px-5 py-3" href={href(basePath, params, result.page + 1)}>
              Next
            </Link>
          )}
        </div>
      )}
    </div>
  );
}