"use client";

import { useSheetHistory } from "./use-sheet-history";
import React, { useEffect, useState } from "react";
import {
  MODE_GATEWAY_CONTENT,
  MODE_ORDER,
} from "@/components/modes/mode-gateway";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { MODE_PILL_BORDER, MODE_TEXT } from "@/components/shell/mode-accent";
import { ModalOverlay } from "@/components/shell/modal-overlay";
import { useObservatoryStore } from "@/state/use-observatory-store";
import { useIsDesktop } from "@/components/shell/window-manager";

/** Dispatched on `window` by anything else that wants the switch overlay. */
export const OPEN_MODE_SWITCH_EVENT = "observatory:open-mode-switch";

/**
 * The perspective pill and its small switch overlay: pick, then confirm. The
 * store is the only source of the current mode. Renders nothing until a mode
 * exists.
 */
export function ModeSwitch() {
  const desktop = useIsDesktop();
  const mode = useObservatoryStore((state) => state.mode);
  const setMode = useObservatoryStore((state) => state.setMode);
  const [choice, setChoice] = useState<ObservatoryMode | null>(null);

  useEffect(() => {
    if (mode === null) return;
    const open = () => setChoice(mode);
    window.addEventListener(OPEN_MODE_SWITCH_EVENT, open);
    return () => window.removeEventListener(OPEN_MODE_SWITCH_EVENT, open);
  }, [mode]);

  const finish = useSheetHistory(
    "mode",
    choice !== null && !desktop,
    () => setChoice(null),
    () => setChoice(mode),
  );
  const close = () => finish();
  if (mode === null) return null;

  return (
    <div className="flex h-full items-center">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={choice !== null}
        // Starts with what the button shows ("Explorer mode"), for voice control.
        aria-label={`${MODE_GATEWAY_CONTENT[mode].title} mode. Switch perspective`}
        title="Ready to change perspective"
        className={`h-7 [@media(pointer:coarse)]:h-11 whitespace-nowrap rounded-lg border bg-white/5 px-2 uppercase tracking-wider focus-visible:outline focus-visible:outline-2 ${MODE_TEXT[mode]} ${MODE_PILL_BORDER[mode]}`}
        onClick={() => setChoice(mode)}
      >
        {MODE_GATEWAY_CONTENT[mode].title}
        <span className="hidden sm:inline"> mode</span>
      </button>

      {choice !== null ? (
        <ModalOverlay
          title="Switch perspective"
          onClose={close}
          sheet={!desktop}
        >
          <p className="text-xs leading-5 text-observatory-muted">
            {desktop
              ? "Open windows are carried over. Any beyond the new mode's limit are minimized."
              : "Choose how to explore this portfolio. You can switch again from More."}
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {MODE_ORDER.map((option) => (
              <button
                key={option}
                type="button"
                data-autofocus={option === mode || undefined}
                aria-pressed={option === choice}
                className={`min-h-16 rounded-lg border px-2 py-2 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 ${MODE_TEXT[option]} ${option === choice ? `bg-white/10 ${MODE_PILL_BORDER[option]}` : "border-white/10"}`}
                onClick={() => setChoice(option)}
              >
                {MODE_GATEWAY_CONTENT[option].title}
                {option === mode ? (
                  <span className="block text-[11px] text-observatory-ink/65">
                    current
                  </span>
                ) : null}
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={choice === mode}
              className="min-h-11 flex-1 rounded-lg bg-observatory-ink px-3 text-observatory-surface disabled:opacity-40"
              onClick={() => {
                finish(() => setMode(choice));
              }}
            >
              Switch mode
            </button>
            <button
              type="button"
              className="min-h-11 flex-1 rounded-lg border border-white/10 px-3 hover:bg-white/5"
              onClick={close}
            >
              Cancel
            </button>
          </div>
        </ModalOverlay>
      ) : null}
    </div>
  );
}
