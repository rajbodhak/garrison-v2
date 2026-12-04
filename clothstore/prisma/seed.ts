import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const tree: Record<string, string[]> = {
  Men: ["Shirts", "T-Shirts", "Pants", "Jeans", "Ethnic"],
  Women: ["Sarees", "Kurtis", "Tops", "Leggings", "Dupattas"],
  Kids: ["Boys", "Girls", "Infants"],
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  let order = 0;
  for (const [parentName, subs] of Object.entries(tree)) {
    const parent = await prisma.category.upsert({
      where: { slug: slug(parentName) },
      update: {},
      create: { name: parentName, slug: slug(parentName), sortOrder: order++ },
    });
    for (const sub of subs) {
      const s = `${slug(parentName)}-${slug(sub)}`;
      await prisma.category.upsert({
        where: { slug: s },
        update: {},
        create: { name: sub, slug: s, parentId: parent.id },
      });
    }
  }
  console.log("Seeded categories");
}

main().finally(() => prisma.$disconnect());