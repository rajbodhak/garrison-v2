import { shop } from "@/lib/shop";

export const metadata = { title: "Find our shop" };

export default function ContactPage() {
  const { lat, lng } = shop;
  // Official "Share > Embed a map" link if provided, otherwise a coordinates-based embed
  const embed = shop.mapEmbedSrc || `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const openMap = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-heading text-3xl">Find our shop</h1>

      <div className="mt-4 space-y-1 rounded-xl border border-line bg-surface p-4">
        <p className="font-medium">{shop.name}</p>
        <p className="text-soft">{shop.address}</p>
        <p className="text-soft">{shop.hours}</p>
      </div>

      <iframe
        title="Shop location map"
        src={embed}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        className="mt-4 h-72 w-full rounded-xl border-0 md:h-96"
      />
      <p className="mt-1 text-xs text-soft">
        <a href={openMap} className="underline" target="_blank" rel="noreferrer">
          Open in Google Maps
        </a>
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <a href={directions} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center rounded-lg bg-black text-white">
          Get directions
        </a>
        <a href={`https://wa.me/${shop.whatsapp}`} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center rounded-lg bg-accent text-white">
          WhatsApp
        </a>
        <a href={`tel:${shop.phone.replace(/\s/g, "")}`} className="flex h-12 items-center justify-center rounded-lg border border-line bg-surface">
          Call {shop.phone}
        </a>
      </div>
    </div>
  );
}