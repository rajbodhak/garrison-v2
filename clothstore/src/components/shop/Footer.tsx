import Link from "next/link";
import { shop } from "@/lib/shop";

export default function Footer() {
  return (
    <footer className="mt-16 bg-black text-paper">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm md:grid-cols-3">
        <div>
          <p className="font-heading text-xl">{shop.name}</p>
          <p className="mt-2 opacity-70">{shop.tagline}</p>
        </div>
        <div className="opacity-90">
          <p>{shop.address}</p>
          <p className="mt-1">{shop.hours}</p>
          <Link href="/contact" className="mt-2 inline-block underline">
            View on map
          </Link>
        </div>
        <div>
          <a
            href={`https://wa.me/${shop.whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="inline-block rounded-lg bg-accent px-4 py-3 text-white"
          >
            Chat on WhatsApp
          </a>
          <p className="mt-2 opacity-70">{shop.phone}</p>
        </div>
      </div>
    </footer>
  );
}