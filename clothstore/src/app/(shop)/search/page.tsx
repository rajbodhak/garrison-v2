import { getProducts, type ListParams } from "@/lib/catalog";
import ProductListing from "@/components/shop/ProductListing";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const sp = await searchParams;
  const result = sp.q ? await getProducts({}, sp) : { items: [], total: 0, page: 1, pages: 1 };

  return (
    <div>
      <h1 className="mb-4 font-heading text-3xl">{sp.q ? `Results for “${sp.q}”` : "Search"}</h1>
      <ProductListing basePath="/search" result={result} params={sp} />
    </div>
  );
}