"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { ProfileAccent } from "@/features/profile/accent";

export interface SectionIndexEntry {
  id: string;
  title: string;
}

type Overflow = "none" | "start" | "end" | "both";

const ARROW =
  "absolute top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-observatory-panel text-sm leading-none shadow-md transition-opacity hover:bg-white/10 motion-reduce:transition-none";

/**
 * The profile's section index: a sticky row of chips that scrolls the window to
 * a section. When there are more chips than fit, the row shows it: a fade and an
 * arrow on each side that has more, so the off-screen sections are visible as
 * a possibility instead of silently clipped.
 *
 * Every chip is a real button in the tab order (focusing one scrolls it into
 * view). The named arrows allow scrolling without jumping to a section.
 */
export function SectionIndex({
  entries,
  accent,
  onJump,
}: {
  entries: readonly SectionIndexEntry[];
  accent: ProfileAccent;
  onJump: (id: string) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState<Overflow>("none");

  const measure = useCallback(() => {
    const element = track.current;
    if (!element) return;
    const start = element.scrollLeft > 1;
    const end =
      element.scrollWidth - element.clientWidth - element.scrollLeft > 1;
    setOverflow(start && end ? "both" : start ? "start" : end ? "end" : "none");
  }, []);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    measure();
    element.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    observer?.observe(element);
    return () => {
      element.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [measure, entries.length]);

  const scrollBy = (direction: 1 | -1) => {
    const element = track.current;
    if (!element) return;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy?.({
      left: direction * Math.max(120, element.clientWidth * 0.7),
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const more = overflow === "start" || overflow === "both";
  const less = overflow === "end" || overflow === "both";

  return (
    <nav
      aria-label="Profile sections"
      data-overflow={overflow}
      className="sticky top-0 z-10 -mx-1 bg-observatory-panel/80 px-1 backdrop-blur"
    >
      <div className="relative">
        <div
          ref={track}
          data-section-track
          className="flex gap-2 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {entries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              data-jump={entry.id}
              onClick={() => onJump(entry.id)}
              className={`shrink-0 rounded-full border border-white/10 px-3 py-1 font-mono text-[11px] text-observatory-muted transition duration-observatory hover:bg-white/10 hover:text-observatory-ink motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 ${accent.focus} [@media(pointer:coarse)]:min-h-11`}
            >
              {entry.title}
            </button>
          ))}
        </div>

        {more ? (
          <>
            <span
              aria-hidden="true"
              data-fade="start"
              className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-observatory-panel to-transparent"
            />
            <button
              type="button"
              aria-label="Scroll to earlier sections"
              data-scroll="start"
              onClick={() => scrollBy(-1)}
              className={`${ARROW} left-0 ${accent.text}`}
            >
              ‹
            </button>
          </>
        ) : null}
        {less ? (
          <>
            <span
              aria-hidden="true"
              data-fade="end"
              className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-observatory-panel to-transparent"
            />
            <button
              type="button"
              aria-label="Scroll to later sections"
              data-scroll="end"
              onClick={() => scrollBy(1)}
              className={`${ARROW} right-0 ${accent.text}`}
            >
              ›
            </button>
          </>
        ) : null}
      </div>
    </nav>
  );
}
