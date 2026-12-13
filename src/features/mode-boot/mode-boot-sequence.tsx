"use client";

import React, { useEffect, useLayoutEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MODE_BOOT, type BootMode } from "./content";
import { BootMotif } from "./motifs";

/**
 * Explorer's and Engineer's entrance: a short, decorative transition into the
 * mode's own desktop. It shows no progress figure and no system status, and it
 * never blocks anything: Skip is there from the first frame, Escape also
 * skips, and nothing here takes or traps focus. With reduced motion it does
 * not play at all.
 */
export function ModeBootSequence({
  mode,
  onComplete,
  durationMs,
}: {
  mode: BootMode;
  onComplete: () => void;
  durationMs?: number;
}) {
  const content = MODE_BOOT[mode];
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) {
      onComplete();
      return;
    }
    const timer = window.setTimeout(
      onComplete,
      durationMs ?? content.durationMs,
    );
    return () => window.clearTimeout(timer);
  }, [reduced, onComplete, durationMs, content.durationMs]);

  useEffect(() => {
    const skip = (event: KeyboardEvent) => {
      if (event.key === "Escape") onComplete();
    };
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }, [onComplete]);

  // If the visitor was on Skip when it went away, hand focus to the desktop
  // rather than dropping it on the page.
  useLayoutEffect(() => {
    const root = rootRef.current;
    return () => {
      if (root?.contains(document.activeElement))
        document
          .querySelector<HTMLElement>("[data-shell-surface]")
          ?.focus({ preventScroll: true });
    };
  }, []);

  if (reduced) return null;

  return (
    <div
      ref={rootRef}
      data-mode-boot={mode}
      className="relative flex min-h-[60svh] items-center justify-center overflow-hidden px-4 py-8"
      style={{
        background: `radial-gradient(60% 50% at 50% 42%, color-mix(in srgb, ${content.accent.glow} 14%, transparent), transparent)`,
      }}
    >
      <div className="w-full max-w-md text-center">
        <div className={content.accent.text}>
          <BootMotif mode={mode} animate />
        </div>
        <motion.h2
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className={`mt-6 text-2xl font-semibold tracking-wide ${content.accent.text}`}
        >
          {content.title}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="mt-2 text-sm text-observatory-muted"
        >
          {content.tagline}
        </motion.p>
        <p role="status" className="sr-only">
          {content.announcement}
        </p>
        <button
          type="button"
          onClick={onComplete}
          className={`mt-6 min-h-10 rounded-full border px-4 font-mono text-xs text-observatory-ink focus-visible:outline focus-visible:outline-2 ${content.accent.border}`}
        >
          Skip
        </button>
      </div>
    </div>
  );
}
