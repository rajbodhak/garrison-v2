"use client";

import { useRef, useState } from "react";
import Image from "next/image";

// Swipe left/right on mobile; dots show position and are tappable.
export default function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);

  if (images.length === 0) return <div className="aspect-[3/4] rounded-lg bg-line" />;

  return (
    <div>
      <div
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          setI(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((url, idx) => (
          <div key={url} className="relative aspect-[3/4] w-full flex-none snap-center bg-line">
            <Image
              src={url}
              alt={`${alt} ${idx + 1}`}
              fill
              priority={idx === 0}
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {images.map((url, idx) => (
            <button
              key={url}
              aria-label={`Photo ${idx + 1}`}
              onClick={() => ref.current?.scrollTo({ left: idx * ref.current.clientWidth, behavior: "smooth" })}
              className={`h-2 rounded-full transition-all ${idx === i ? "w-6 bg-ink" : "w-2 bg-line"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}