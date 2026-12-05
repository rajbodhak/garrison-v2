import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getProducts, type ListParams } from "@/lib/catalog";
import ProductListing from "@/components/shop/ProductListing";

type Props = {
  params: Promise<{ category: string; sub: string }>;
  searchParams: Promise<ListParams>;
};

export default async function SubCategoryPage({ params, searchParams }: Props) {
  const { category, sub } = await params;
  const sp = await searchParams;

  const parent = await prisma.category.findFirst({
    where: { slug: category, parentId: null },
    include: { children: { orderBy: { name: "asc" } } },
  });
  const current = parent?.children.find((c) => c.slug === `${category}-${sub}`);
  if (!parent || !current) notFound();

  const result = await getProducts({ categoryId: current.id }, sp);

  return (
    <div>
      <p className="text-sm text-soft">
        <Link href={`/${parent.slug}`} className="underline">
          {parent.name}
        </Link>{" "}
        / {current.name}
      </p>
      <h1 className="font-heading text-3xl">{current.name}</h1>

      <div className="my-4 flex gap-2 overflow-x-auto pb-1">
        <Link href={`/${parent.slug}`} className="whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-sm">
          All {parent.name}
        </Link>
        {parent.children.map((c) => {
          const active = c.id === current.id;
          return (
            <Link
              key={c.id}
              href={`/${parent.slug}/${c.slug.slice(parent.slug.length + 1)}`}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm ${
                active ? "bg-black text-white" : "border border-line bg-surface"
              }`}
            >
              {c.name}
            </Link>
          );
        })}
      </div>

      <ProductListing basePath={`/${parent.slug}/${sub}`} result={result} params={sp} />
    </div>
  );
}