"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  MODE_GATEWAY_CONTENT,
  MODE_ORDER,
} from "@/components/modes/mode-gateway";
import { MODE_PILL_BORDER, MODE_TEXT } from "@/components/shell/mode-accent";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * The perspective pill and its small switch panel. The store is the only source
 * of the current mode. Renders nothing until a mode exists.
 */
export function ModeSwitch() {
  const mode = useObservatoryStore((state) => state.mode);
  const setMode = useObservatoryStore((state) => state.setMode);
  const [open, setOpen] = useState(false);
  const pillRef = useRef<HTMLButtonElement>(null);
  const currentRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    currentRef.current?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", closeOutside);
    return () => window.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  if (mode === null) return null;

  const close = () => {
    setOpen(false);
    pillRef.current?.focus();
  };

  return (
    <div
      ref={rootRef}
      className="flex h-full items-center"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) close();
      }}
    >
      <button
        ref={pillRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Perspective: ${MODE_GATEWAY_CONTENT[mode].title}. Switch perspective`}
        title="Ready to change perspective"
        className={`h-8 whitespace-nowrap rounded-lg border bg-white/5 px-2 uppercase tracking-wider focus-visible:outline focus-visible:outline-2 ${MODE_TEXT[mode]} ${MODE_PILL_BORDER[mode]}`}
        onClick={() => setOpen((value) => !value)}
      >
        {MODE_GATEWAY_CONTENT[mode].title}
        <span className="hidden sm:inline"> mode</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Switch perspective"
          className="fixed left-2 top-11 z-[1150] w-56 space-y-1 rounded-xl border border-white/10 bg-observatory-elevated p-2 shadow-2xl sm:left-32"
        >
          {MODE_ORDER.map((option) => (
            <button
              key={option}
              ref={option === mode ? currentRef : undefined}
              type="button"
              aria-pressed={option === mode}
              className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-left hover:bg-white/5 focus-visible:outline focus-visible:outline-1 ${MODE_TEXT[option]}`}
              onClick={() => {
                setMode(option);
                close();
              }}
            >
              {MODE_GATEWAY_CONTENT[option].title}
              {option === mode ? <span aria-hidden="true">current</span> : null}
            </button>
          ))}
          <button
            type="button"
            className="min-h-10 w-full rounded-lg px-3 text-left text-observatory-muted hover:bg-white/5"
            onClick={close}
          >
            Cancel
          </button>
        </div>
      ) : null}
    </div>
  );
}
