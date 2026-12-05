import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Gallery from "@/components/shop/Gallery";
import AddToCart from "@/components/shop/AddToCart";
import ProductCard from "@/components/shop/ProductCard";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await prisma.product.findFirst({ where: { slug, isActive: true }, select: { name: true } });
  return { title: p?.name ?? "Product" };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: { category: { include: { parent: true } } },
  });
  if (!p) notFound();

  const related = await prisma.product.findMany({
    where: { categoryId: p.categoryId, isActive: true, id: { not: p.id } },
    orderBy: { createdAt: "desc" },
    take: 4,
  });

  const parent = p.category.parent;
  const catHref = parent ? `/${parent.slug}/${p.category.slug.slice(parent.slug.length + 1)}` : `/${p.category.slug}`;
  const off = p.mrp && p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;

  return (
    <div className="pb-24 md:pb-0">
      <p className="mb-4 text-sm text-soft">
        {parent && (
          <>
            <Link href={`/${parent.slug}`} className="underline">
              {parent.name}
            </Link>{" "}
            /{" "}
          </>
        )}
        <Link href={catHref} className="underline">
          {p.category.name}
        </Link>
      </p>

      <div className="grid gap-8 md:grid-cols-2">
        <Gallery images={p.images} alt={p.name} />

        <div>
          <h1 className="font-heading text-3xl">{p.name}</h1>
          <p className="mt-3 text-2xl">
            ₹{p.price.toLocaleString("en-IN")}
            {off > 0 && (
              <>
                <span className="ml-3 text-base text-soft line-through">₹{p.mrp!.toLocaleString("en-IN")}</span>
                <span className="ml-3 rounded bg-accent px-2 py-1 text-sm text-white">{off}% off</span>
              </>
            )}
          </p>

          <div className="mt-6">
            <AddToCart
              product={{
                id: p.id,
                slug: p.slug,
                name: p.name,
                price: p.price,
                image: p.images[0] ?? null,
                sizes: p.sizes,
                inStock: p.inStock,
              }}
            />
          </div>

          {p.description && <p className="mt-8 whitespace-pre-line text-soft">{p.description}</p>}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-heading text-2xl">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}