import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import ProductCard from "@/components/shop/ProductCard";
import Hero, { type HeroImage, type HeroRow } from "@/components/shop/Hero";
import { shop } from "@/lib/shop";

export const revalidate = 60; // refresh at most once a minute after admin changes

export default async function HomePage() {
  const cats = await prisma.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: {
      children: {
        orderBy: { name: "asc" },
        include: { _count: { select: { products: { where: { isActive: true } } } } },
      },
    },
  });

  // Hero rows: Men / Women / Kids, each with its sub-category names
  // (only ones that have products; if none have yet, show all of them)
  const hidden = new Set(shop.heroHide); // sub-categories kept out of the banner
  const rows: HeroRow[] = cats.map((c) => {
    const visible = c.children.filter((s) => !hidden.has(s.slug));
    const withProducts = visible.filter((s) => s._count.products > 0);
    const list = shop.heroOnlyWithProducts && withProducts.length > 0 ? withProducts : visible;
    return { name: c.name, slug: c.slug, subs: list.map((s) => s.name) };
  });

  // newest product photo for each main category (used by the tiles, and by the hero as a fallback)
  const catProducts = await Promise.all(
    cats.map((c) =>
      prisma.product.findFirst({
        where: {
          isActive: true,
          images: { isEmpty: false },
          categoryId: { in: [c.id, ...c.children.filter((x) => !hidden.has(x.slug)).map((x) => x.id)] },
        },
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, images: true },
      })
    )
  );

  // Hero photos: the ones the admin chose under Admin > Home banner.
  // If none were chosen, fall back to the newest product photos.
  const manual = await prisma.heroImage.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    take: 4,
  });

  let heroImages: HeroImage[];
  if (manual.length > 0) {
    heroImages = manual.map((m) => ({ src: m.url, alt: m.alt || "New collection" }));
  } else {
    const used = catProducts.filter((p): p is NonNullable<typeof p> => p !== null);
    const extra = await prisma.product.findFirst({
      where: { isActive: true, images: { isEmpty: false }, id: { notIn: used.map((p) => p.id) } },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, images: true },
    });
    heroImages = [...used, ...(extra ? [extra] : [])].slice(0, 4).map((p) => ({ src: p.images[0], alt: p.name }));
  }

  const tiles = cats.map((c, i) => ({
    slug: c.slug,
    name: c.name,
    // your own photo from shop.categoryImages if set, otherwise the newest product photo
    image: shop.categoryImages[c.slug] ?? catProducts[i]?.images[0] ?? null,
  }));

  const latest = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  return (
    <div>
      <Hero rows={rows} images={heroImages} showButton={latest.length > 0} />

      <section className="mt-10">
        <h2 className="mb-4 font-heading text-2xl">Shop by category</h2>
        <div className="grid grid-cols-3 gap-2 md:gap-4">
          {tiles.map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="group relative aspect-[3/4] overflow-hidden rounded-lg bg-line">
              {t.image && (
                <Image
                  src={t.image}
                  alt={t.name}
                  fill
                  sizes="33vw"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
              )}
              <span className="absolute inset-x-0 bottom-0 bg-black/60 py-3 text-center font-heading text-base text-white md:text-2xl">
                {t.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {latest.length > 0 && (
        <section id="new-arrivals" className="mt-12 scroll-mt-32">
          <h2 className="mb-5 font-heading text-2xl">New arrivals</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
            {latest.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}