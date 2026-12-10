"use client";

import React, { useEffect, useState } from "react";
import {
  MODE_GATEWAY_CONTENT,
  MODE_ORDER,
} from "@/components/modes/mode-gateway";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

/**
 * Stable first render. The server and the first client render must produce the
 * same markup, so the clock starts as a fixed placeholder (same width as a real
 * HH:MM:SS value) and the real time is filled in after mount.
 */
export const STATUS_BAR_TIME_PLACEHOLDER = "--:--:--";

// Same accent per mode as the gateway cards.
const MODE_ACCENT_CLASS: Record<ObservatoryMode, string> = {
  recruiter: "text-observatory-amber",
  explorer: "text-observatory-violet",
  engineer: "text-observatory-cyan",
};

/**
 * Switches perspective after the gateway. The store is the only source of the
 * current mode, so there is nothing to keep in sync here. Renders nothing until
 * a mode exists: first-time visitors choose one in the gateway.
 *
 * A native select gives keyboard, touch and screen reader support and fits a
 * phone-width bar. The 16px text on touch devices stops iOS zooming on focus.
 */
function ModeSwitch() {
  const mode = useObservatoryStore((state) => state.mode);
  const setMode = useObservatoryStore((state) => state.setMode);

  if (mode === null) return null;

  return (
    <label className="flex h-full items-center gap-2">
      <span className="sr-only sm:not-sr-only">Perspective</span>
      <select
        value={mode}
        onChange={(event) => setMode(event.target.value as ObservatoryMode)}
        className={`h-8 cursor-pointer rounded-lg border border-white/15 bg-observatory-elevated px-2 font-mono text-[11px] [color-scheme:dark] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current [@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:text-base ${MODE_ACCENT_CLASS[mode]}`}
      >
        {MODE_ORDER.map((option) => (
          <option
            key={option}
            value={option}
            className="bg-observatory-elevated text-observatory-ink"
          >
            {MODE_GATEWAY_CONTENT[option].title}
          </option>
        ))}
      </select>
    </label>
  );
}

export function StatusBar() {
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    setTime(new Date());
    const timer = window.setInterval(() => setTime(new Date()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="flex h-10 items-center justify-between border-b border-white/10 bg-observatory-panel/95 gap-2 px-4 font-mono text-[11px] text-observatory-muted backdrop-blur">
      <span className="whitespace-nowrap">
        ◈ MYSTIFY <span className="max-[359px]:sr-only">OBSERVATORY</span>
      </span>
      <div className="flex h-full items-center gap-3">
        <ModeSwitch />
        <span>
          {time
            ? time.toLocaleTimeString([], { hour12: false })
            : STATUS_BAR_TIME_PLACEHOLDER}
        </span>
      </div>
    </header>
  );
}
