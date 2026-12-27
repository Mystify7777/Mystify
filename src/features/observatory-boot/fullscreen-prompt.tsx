"use client";

import React, { useEffect, useRef } from "react";
import { enterFullscreen } from "@/features/observatory-boot/fullscreen";

interface FullscreenPromptProps {
  /** Called once the visitor has chosen, whichever way. */
  onDone: () => void;
}

const BUTTON =
  "min-h-11 whitespace-nowrap rounded-md border px-5 py-2.5 font-mono text-xs uppercase tracking-[0.16em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-observatory-amber focus-visible:ring-offset-2 focus-visible:ring-offset-observatory-surface";

/** Asked once, before the intro: full screen, or carry on as is. */
export function FullscreenPrompt({ onDone }: FullscreenPromptProps) {
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    primaryRef.current?.focus();
    const declineOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDone();
    };
    window.addEventListener("keydown", declineOnEscape);
    return () => window.removeEventListener("keydown", declineOnEscape);
  }, [onDone]);

  return (
    <section
      aria-labelledby="fullscreen-prompt-heading"
      className="observatory-boot flex items-center justify-center px-4"
    >
      <div className="mx-auto max-w-md text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-observatory-muted">
          Before we begin
        </p>
        <h1
          id="fullscreen-prompt-heading"
          className="mt-4 text-3xl font-medium tracking-tight text-observatory-ink sm:text-4xl"
        >
          Best in <span className="text-observatory-amber">full screen.</span>
        </h1>
        <p className="mt-4 text-sm leading-6 text-observatory-muted sm:text-base">
          The Observatory is more immersive without the browser around it. You
          can leave full screen at any time with Esc.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            ref={primaryRef}
            type="button"
            onClick={() => {
              enterFullscreen();
              onDone();
            }}
            className={`${BUTTON} border-observatory-amber bg-observatory-amber font-semibold text-observatory-surface hover:brightness-110`}
          >
            Enter full screen
          </button>
          <button
            type="button"
            onClick={onDone}
            className={`${BUTTON} border-observatory-amber/40 text-observatory-ink hover:border-observatory-amber`}
          >
            Continue in normal view
          </button>
        </div>
      </div>
    </section>
  );
}
