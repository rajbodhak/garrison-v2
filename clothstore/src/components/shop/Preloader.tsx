"use client";

import { useEffect, useState } from "react";
import { shop } from "@/lib/shop";
import { markRevealed } from "@/lib/reveal";
import SunEmblem from "./SunEmblem";

// This flag lives in the page's memory:
//  - it starts as false on the first visit AND after every hard refresh, so the loader plays
//  - it becomes true afterwards, so moving between pages inside the site does NOT replay it
let hasPreloadedThisLoad = false;

const MIN_MS = 1800; // shortest time the loader stays
const MAX_MS = 4500; // never make visitors wait longer than this
const EXIT_MS = 800; // slide-up time

export default function Preloader() {
  const [phase, setPhase] = useState<"show" | "exit" | "gone">(hasPreloadedThisLoad ? "gone" : "show");

  useEffect(() => {
    if (hasPreloadedThisLoad) {
      markRevealed();
      return;
    }

    // people who turned off animations on their phone skip the loader
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hasPreloadedThisLoad = true;
      markRevealed();
      setPhase("gone");
      return;
    }

    document.body.style.overflow = "hidden"; // no scrolling behind the loader
    const timers: ReturnType<typeof setTimeout>[] = [];
    let finished = false;
    let minDone = false;
    let loaded = document.readyState === "complete";

    const finish = () => {
      if (finished) return;
      finished = true;
      markRevealed(); // the home page starts typing and zooming now
      setPhase("exit");
      timers.push(
        setTimeout(() => {
          hasPreloadedThisLoad = true;
          document.body.style.overflow = "";
          setPhase("gone");
        }, EXIT_MS)
      );
    };

    const check = () => {
      if (minDone && loaded) finish();
    };
    const onLoad = () => {
      loaded = true;
      check();
    };

    timers.push(
      setTimeout(() => {
        minDone = true;
        check();
      }, MIN_MS)
    );
    timers.push(setTimeout(finish, MAX_MS));
    if (!loaded) window.addEventListener("load", onLoad, { once: true });

    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("load", onLoad);
      document.body.style.overflow = "";
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-black text-paper"
      style={{
        transform: phase === "exit" ? "translateY(-100%)" : "translateY(0)",
        transition: `transform ${EXIT_MS}ms cubic-bezier(0.76, 0, 0.24, 1)`,
      }}
    >
      {/* the emblem's artwork sits in the middle of a wide box, so the box is wider than it is tall */}
      <SunEmblem className="w-44 md:w-60" spinDuration={1.4} />

      <span className="font-heading text-2xl uppercase md:text-3xl [animation:pre-word_1s_ease-out_both]">
        {shop.name}
      </span>

      <span className="h-0.5 w-28 overflow-hidden bg-white/20">
        <span className="block h-full bg-accent [animation:pre-bar_1800ms_ease-out_both]" />
      </span>
    </div>
  );
}