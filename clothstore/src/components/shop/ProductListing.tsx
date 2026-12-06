import Link from "next/link";
import type { ListParams } from "@/lib/catalog";
import ProductCard, { type CardProduct } from "./ProductCard";
import FilterBar from "./FilterBar";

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
  return (
    <div>
      <FilterBar basePath={basePath} q={params.q} size={params.size} sort={params.sort} total={result.total} />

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