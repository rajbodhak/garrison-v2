import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// ===== EDIT THIS LIST to change the shop's categories =====
// Main categories (Men / Women / Kids) with their sub-categories.
// (Kids items are named "Vests" and "Frocks" because the hero already shows "KIDS" in red,
//  so "Kids Vests" would read "KIDS KIDS VESTS". Change the names here if you prefer.)
const tree: Record<string, string[]> = {
  Men: ["T-Shirt", "Shirt", "Half Pants", "Trouser", "Jeans", "Vest", "Underwear"],
  Women: ["Maxi", "Kurti", "Leggings", "Blouse", "Panty", "Chaddar", "Slips", "Tant Saree"],
  Kids: ["Sets", "Vests", "Frocks", "Half Pants"],
};

// Old categories whose products should move to a new one (so nothing is lost).
// Format: "old-slug": "new-slug". Add more lines if you need them.
const MOVE: Record<string, string> = {
  "men-shirts": "men-shirt",
  "men-t-shirts": "men-t-shirt",
  "men-pants": "men-trouser",
  "women-kurtis": "women-kurti",
  "women-sarees": "women-tant-saree",
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Safe to run any number of times, on a new or an existing database.
async function main() {
  const keep = new Set<string>();
  let order = 0;

  // 1. create / update the categories from the list above
  for (const [parentName, subs] of Object.entries(tree)) {
    const sortOrder = order++;
    const parent = await prisma.category.upsert({
      where: { slug: slug(parentName) },
      update: { name: parentName, sortOrder, parentId: null },
      create: { name: parentName, slug: slug(parentName), sortOrder },
    });
    keep.add(parent.slug);

    for (const sub of subs) {
      const s = `${parent.slug}-${slug(sub)}`;
      await prisma.category.upsert({
        where: { slug: s },
        update: { name: sub, parentId: parent.id },
        create: { name: sub, slug: s, parentId: parent.id },
      });
      keep.add(s);
    }
  }

  // 2. move products out of renamed categories
  for (const [from, to] of Object.entries(MOVE)) {
    const a = await prisma.category.findUnique({ where: { slug: from } });
    const b = await prisma.category.findUnique({ where: { slug: to } });
    if (a && b && a.id !== b.id) {
      const moved = await prisma.product.updateMany({ where: { categoryId: a.id }, data: { categoryId: b.id } });
      if (moved.count > 0) console.log(`Moved ${moved.count} product(s): ${from} -> ${to}`);
    }
  }

  // 3. remove old categories that are not in the list any more (only if they are empty)
  const old = await prisma.category.findMany({
    where: { slug: { notIn: [...keep] } },
    include: { _count: { select: { products: true } } },
  });
  old.sort((a, b) => (b.parentId ? 1 : 0) - (a.parentId ? 1 : 0)); // sub-categories before their parents

  for (const c of old) {
    if (c._count.products > 0) {
      console.log(`KEPT "${c.name}": it still has ${c._count.products} product(s). Move them to a new category in admin, then run this again.`);
      continue;
    }
    try {
      await prisma.category.delete({ where: { id: c.id } });
      console.log(`Deleted old empty category: ${c.name}`);
    } catch {
      console.log(`KEPT "${c.name}": something still depends on it.`);
    }
  }

  console.log("Categories are up to date.");
}

main().finally(() => prisma.$disconnect());