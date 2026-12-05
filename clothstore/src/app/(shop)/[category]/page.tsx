import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getProducts, type ListParams } from "@/lib/catalog";
import ProductListing from "@/components/shop/ProductListing";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<ListParams> };

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const sp = await searchParams;

  const cat = await prisma.category.findFirst({
    where: { slug: category, parentId: null },
    include: { children: { orderBy: { name: "asc" } } },
  });
  if (!cat) notFound();

  const result = await getProducts({ categoryId: { in: [cat.id, ...cat.children.map((c) => c.id)] } }, sp);

  return (
    <div>
      <h1 className="font-heading text-3xl">{cat.name}</h1>

      <div className="my-4 flex gap-2 overflow-x-auto pb-1">
        <span className="whitespace-nowrap rounded-full bg-black px-4 py-2 text-sm text-white">All</span>
        {cat.children.map((c) => (
          <Link
            key={c.id}
            href={`/${cat.slug}/${c.slug.slice(cat.slug.length + 1)}`}
            className="whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-sm"
          >
            {c.name}
          </Link>
        ))}
      </div>

      <ProductListing basePath={`/${cat.slug}`} result={result} params={sp} />
    </div>
  );
}