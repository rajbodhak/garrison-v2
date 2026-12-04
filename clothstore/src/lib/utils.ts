export function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const orderCode = (n: number) => `ORD-${n}`;

export const formatINR = (n: number) => `₹${n.toLocaleString("en-IN")}`;