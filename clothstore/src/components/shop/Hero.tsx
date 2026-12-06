"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { shop } from "@/lib/shop";
import { REVEAL_EVENT, isRevealed } from "@/lib/reveal";
import Link from "next/link";

// One row of the heading: red main category + black sub-category names that type in and out
export type HeroRow = { name: string; slug: string; subs: string[] };
export type HeroImage = { src: string; alt: string };

const SLIDE_MS = 5000; // how long each photo stays
const TYPE_MS = 80; // typing speed per letter
const DELETE_MS = 45; // deleting speed per letter
const HOLD_MS = 1600; // how long a finished word stays

const HEADING =
  "font-heading text-[1.9rem] font-bold uppercase leading-[1.1] tracking-tight sm:text-5xl md:text-[2.6rem] lg:text-6xl";

// Types each word, holds, deletes it, then moves to the next word (loops).
// Waits while `paused` is true (i.e. while the loading screen is still showing).
function useTypeCycle(words: string[], startDelay: number, instant: boolean, paused: boolean) {
  const key = words.join("|");
  const [text, setText] = useState("");

  useEffect(() => {
    const list = key ? key.split("|") : [];
    if (instant) {
      setText(list[0] ?? "");
      return;
    }
    if (list.length === 0 || paused) return;

    let w = 0;
    let n = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const word = list[w];
      if (!deleting) {
        n++;
        setText(word.slice(0, n));
        if (n === word.length) {
          if (list.length === 1) return; // single word: just stay
          deleting = true;
          timer = setTimeout(tick, HOLD_MS);
          return;
        }
        timer = setTimeout(tick, TYPE_MS);
      } else {
        n--;
        setText(word.slice(0, n));
        if (n === 0) {
          deleting = false;
          w = (w + 1) % list.length;
          timer = setTimeout(tick, 250);
          return;
        }
        timer = setTimeout(tick, DELETE_MS);
      }
    };

    timer = setTimeout(tick, startDelay);
    return () => clearTimeout(timer);
  }, [key, startDelay, instant, paused]);

  return text;
}

function Row({ row, delay, instant, paused }: { row: HeroRow; delay: number; instant: boolean; paused: boolean }) {
  const words = row.subs.map((s) => `${s.toUpperCase()}.`);
  const typed = useTypeCycle(words, delay, instant, paused);
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");

  return (
    <Link
      href={`/${row.slug}`}
      aria-label={`Shop ${row.name}`}
      className={`${HEADING} flex flex-wrap items-baseline gap-x-3 hover:opacity-80`}
    >
      <span className="text-accent">{row.name}</span>
      {/* the invisible longest word reserves space, so the layout never jumps while typing */}
      <span className="inline-grid" aria-hidden>
        <span className="invisible col-start-1 row-start-1">{longest}</span>
        <span className="col-start-1 row-start-1">
          {typed}
          <span className="ml-1 inline-block h-[0.7em] w-[3px] animate-pulse bg-accent align-baseline" />
        </span>
      </span>
    </Link>
  );
}

// tint = true gives the red photo filter from the reference design (off by default
// so clothes keep their real colours).
export default function Hero({
  rows,
  images,
  showButton = true,
  tint = false,
}: {
  rows: HeroRow[];
  images: HeroImage[];
  showButton?: boolean;
  tint?: boolean;
}) {
  const [i, setI] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [ready, setReady] = useState(false); // becomes true when the loading screen lifts

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    if (isRevealed()) {
      setReady(true);
      return;
    }
    const go = () => setReady(true);
    window.addEventListener(REVEAL_EVENT, go);
    const fallback = setTimeout(go, 6000); // safety: never stay frozen
    return () => {
      window.removeEventListener(REVEAL_EVENT, go);
      clearTimeout(fallback);
    };
  }, []);

  // photos change automatically; there are no manual slide controls
  useEffect(() => {
    if (!ready || images.length < 2 || reduced) return;
    const t = setTimeout(() => setI((v) => (v + 1) % images.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, images.length, reduced, ready]);

  return (
    <section className="relative left-1/2 -mt-6 w-screen -translate-x-1/2 overflow-hidden bg-surface md:min-h-[34rem]">
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-8 pt-8 md:pb-20 md:pt-20">
        <div className="md:w-[48%]">
          <p className="text-xs font-medium uppercase tracking-wide md:text-sm">{shop.tagline}</p>

          <h1 className="mt-4 space-y-1">
            <span className="sr-only">{shop.name}: clothing for men, women and kids</span>
            {rows.map((r, idx) => (
              <Row key={r.slug} row={r} delay={idx * 700} instant={reduced} paused={!ready} />
            ))}
          </h1>

          <p className="mt-6 max-w-md text-soft">
            Fresh styles for the whole family. Add to cart and place your order easily on WhatsApp.
          </p>

          {showButton && (
            <a
              href="#new-arrivals"
              className="mt-6 inline-flex h-12 items-center gap-2 bg-black px-6 text-sm uppercase tracking-wide text-white"
            >
              See what is new <span aria-hidden>→</span>
            </a>
          )}
        </div>
      </div>

      {/* Image panel with the angled corner: below the text on phones, right side on desktop */}
      {images.length > 0 && (
        <div className="relative h-[22rem] w-full [clip-path:polygon(0_12%,20%_0,100%_0,100%_100%,0_100%)] md:absolute md:right-0 md:top-0 md:h-full md:w-[52%] md:[clip-path:polygon(30%_0,100%_0,100%_100%,0_100%)]">
          {images.map((img, idx) => {
            const active = idx === i;
            return (
              <div
                key={img.src}
                className="absolute inset-0"
                style={{
                  opacity: active ? 1 : 0,
                  transform: reduced ? "none" : active && ready ? "scale(1.08)" : "scale(1)",
                  transitionProperty: "opacity, transform",
                  transitionDuration: reduced ? "0ms" : "1000ms, 6000ms",
                  transitionTimingFunction: "ease-out",
                }}
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  priority={idx === 0}
                  sizes="(max-width: 768px) 100vw, 52vw"
                  className={`object-cover object-top ${tint ? "grayscale contrast-125" : ""}`}
                />
              </div>
            );
          })}

          {tint && <div className="pointer-events-none absolute inset-0 bg-accent mix-blend-multiply" />}

          <span className="absolute bottom-0 right-0 h-8 w-8 bg-black [clip-path:polygon(100%_0,100%_100%,0_100%)] md:h-12 md:w-12" />
        </div>
      )}
    </section>
  );
}