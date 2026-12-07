import Image from "next/image";
import Link from "next/link";

export type CardProduct = {
  id: string;
  slug: string;
  name: string;
  price: number;
  mrp: number | null;
  images: string[];
  stock: number;
};

export default function ProductCard({ product: p }: { product: CardProduct }) {
  const off = p.mrp && p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  return (
    <Link href={`/product/${p.slug}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-line">
        {p.images[0] && (
          <Image
            src={p.images[0]}
            alt={p.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        )}
        {off > 0 && (
          <span className="absolute left-2 top-2 rounded bg-accent px-2 py-1 text-xs text-white">{off}% off</span>
        )}
        {p.stock > 0 && p.stock <= 3 && (
          <span className="absolute right-2 top-2 rounded bg-black px-2 py-1 text-xs text-white">
            Only {p.stock} left
          </span>
        )}
        {p.stock <= 0 && (
          <span className="absolute inset-x-0 bottom-0 bg-black/70 py-1 text-center text-xs text-white">
            Sold out
          </span>
        )}
      </div>
      <h3 className="mt-2 truncate text-sm">{p.name}</h3>
      <p className="text-sm">
        <span className="font-medium">₹{p.price.toLocaleString("en-IN")}</span>
        {off > 0 && <span className="ml-2 text-soft line-through">₹{p.mrp!.toLocaleString("en-IN")}</span>}
      </p>
    </Link>
  );
}