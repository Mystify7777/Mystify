"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import { motion, useMotionValue } from "framer-motion";
import { BootMotif } from "@/features/mode-boot/motifs";
import { useMotionAllowed } from "./use-motion-allowed";
import { useScrollPosition } from "./use-scroll-position";

/** Recruiter: a thin rail showing how far through the page you are. */
export function ProgressRail({ className }: { className: string }) {
  const allowed = useMotionAllowed();
  const ref = useRef<HTMLDivElement>(null);
  const progress = useMotionValue(0);
  const read = useCallback(
    (scroller: HTMLElement | null) => {
      const range = scroller
        ? scroller.scrollHeight - scroller.clientHeight
        : 0;
      progress.set(scroller && range > 0 ? scroller.scrollTop / range : 0);
    },
    [progress],
  );
  // It only mirrors the scrollbar, so it stays under reduced motion too.
  useScrollPosition(ref, read, true);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-progress-rail={allowed ? "" : "still"}
      className="pointer-events-none sticky top-0 z-20 -mb-[1.125rem] h-0.5"
    >
      <motion.span
        className={`block h-full origin-left ${className}`}
        style={{ scaleX: progress }}
      />
    </div>
  );
}

/** Explorer: the intro's constellation, drifting slower than the page. */
export function ParallaxMotif() {
  const allowed = useMotionAllowed();
  const ref = useRef<HTMLDivElement>(null);
  const near = useMotionValue(0);
  const far = useMotionValue(0);
  const read = useCallback(
    (scroller: HTMLElement | null) => {
      const top = scroller?.scrollTop ?? 0;
      near.set(-Math.min(top * 0.18, 180));
      far.set(-Math.min(top * 0.07, 90));
    },
    [near, far],
  );
  useScrollPosition(ref, read, allowed);
  if (!allowed) return null;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-parallax=""
      className="pointer-events-none sticky top-0 -z-10 -mb-4 h-0 text-observatory-violet"
    >
      <motion.div
        className="absolute right-0 top-24 w-72 opacity-[0.14]"
        style={{ y: near }}
      >
        <BootMotif mode="explorer" animate />
      </motion.div>
      <motion.div
        className="absolute left-0 top-72 w-56 -scale-x-100 opacity-[0.08]"
        style={{ y: far }}
      >
        <BootMotif mode="explorer" animate={false} />
      </motion.div>
    </div>
  );
}

/**
 * Explorer: an ordered list whose spine draws itself as you scroll down it,
 * and whose entries come forward as they reach the reading line. Without
 * motion it is a plain list with the usual border.
 */
export function TraceList({
  lineClass,
  stillClass,
  className = "",
  children,
  ...props
}: ComponentPropsWithoutRef<"ol"> & {
  lineClass: string;
  stillClass: string;
}) {
  const allowed = useMotionAllowed();
  const ref = useRef<HTMLOListElement>(null);
  const [drawn, setDrawn] = useState(0);
  const read = useCallback((scroller: HTMLElement | null) => {
    const list = ref.current;
    if (!list) return;
    const items = Array.from(list.querySelectorAll<HTMLElement>(":scope > li"));
    const atEnd =
      !scroller ||
      scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
    const view = scroller?.getBoundingClientRect();
    const line = view ? view.top + view.height * 0.8 : Infinity;
    const box = list.getBoundingClientRect();
    const next =
      atEnd || box.height === 0
        ? 1
        : Math.min(1, Math.max(0, (line - box.top) / box.height));
    // Once traced, it stays traced.
    setDrawn((current) => Math.max(current, next));
    for (const item of items) {
      if (atEnd || item.getBoundingClientRect().top < line)
        item.dataset.reached = "true";
    }
  }, []);
  useScrollPosition(ref, read, allowed);
  useEffect(() => {
    if (!allowed) setDrawn(0);
  }, [allowed]);

  return (
    <ol
      ref={ref}
      {...props}
      data-trace={allowed ? "" : undefined}
      className={`relative ${allowed ? "" : stillClass} ${className}`}
    >
      {children}
      {allowed ? (
        <li aria-hidden="true" role="presentation" className="!m-0 !p-0">
          <span
            data-trace-line
            className={`absolute left-0 top-0 h-full w-px origin-top ${lineClass}`}
            style={{ transform: `scaleY(${drawn})` }}
          />
        </li>
      ) : null}
    </ol>
  );
}
