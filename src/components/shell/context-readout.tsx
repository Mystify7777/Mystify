"use client";

import React, { useEffect, useRef, useState } from "react";
import { useChaosCount } from "@/components/shell/chaos";
import { useObservatoryStore } from "@/state/use-observatory-store";
import type { ObservatoryMode } from "@/lib/observatory-mode";

// Wording from the status bar behaviour spec. Engineer lines state only what
// the interface knows: nothing here reports runtime health.
const IDLE_LINE: Record<ObservatoryMode, string> = {
  recruiter: "Welcome, Observer.",
  explorer: "The observatory is watching.",
  engineer: "Select a tool to inspect.",
};
const LONG_IDLE_LINE: Partial<Record<ObservatoryMode, string>> = {
  recruiter: "Take your time.",
  explorer: "The observatory is patient.",
};
const POKE_LINE: Partial<Record<ObservatoryMode, string>> = {
  recruiter: "You're too close, don't poke me or else...",
  explorer: "The observatory does not appreciate being poked.",
};
const WINDOW_LINE: Record<string, string> = {
  profile: "Getting to know me.",
  projects: "Reviewing my work.",
  certifications: "Proof of learning.",
  contact: "Ready to connect.",
};
const STRESS_LINE = "⚠ System under stress.";
const EXPLORING_LINE = "There's more than you can see.";
const REVISIT_LINE = "You've been here before.";

export const IDLE_AFTER_MS = 30_000;
const TRANSIENT_MS = 3_000;

export function ContextReadout({ mode }: { mode: ObservatoryMode }) {
  const activeWindowId = useObservatoryStore((state) => state.activeWindowId);
  const [transient, setTransient] = useState<{ text: string } | null>(null);
  const [idle, setIdle] = useState(false);
  const [previousMode, setPreviousMode] = useState(mode);
  const activeTitle = useObservatoryStore(
    (state) =>
      state.windows.find((item) => item.id === state.activeWindowId)?.title,
  );
  const closedIds = useRef(new Set<string>());
  const stressed = useChaosCount() > 0;

  // Notice a window being opened again after it was closed.
  useEffect(
    () =>
      useObservatoryStore.subscribe((state, previous) => {
        if (state.windows === previous.windows) return;
        const now = new Set(state.windows.map((item) => item.id));
        const before = new Set(previous.windows.map((item) => item.id));
        before.forEach((id) => {
          if (!now.has(id)) closedIds.current.add(id);
        });
        const revisited = [...now].some(
          (id) => !before.has(id) && closedIds.current.has(id),
        );
        if (revisited && mode === "explorer") {
          setTransient({ text: REVISIT_LINE });
        }
      }),
    [mode],
  );

  if (mode !== previousMode) {
    setPreviousMode(mode);
    setTransient({ text: "Switching perspective..." });
  }

  useEffect(() => {
    if (!transient) return;
    const timer = window.setTimeout(() => setTransient(null), TRANSIENT_MS);
    return () => window.clearTimeout(timer);
  }, [transient]);

  useEffect(() => {
    let timer = 0;
    const restart = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), IDLE_AFTER_MS);
    };
    const events = ["pointerdown", "pointermove", "keydown"] as const;
    events.forEach((name) => window.addEventListener(name, restart));
    restart();
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, restart));
    };
  }, []);

  // Each perspective describes an open window in its own register.
  const windowLine = !activeWindowId
    ? undefined
    : mode === "recruiter"
      ? WINDOW_LINE[activeWindowId]
      : mode === "explorer"
        ? EXPLORING_LINE
        : activeWindowId === "engine-room"
          ? "Engine Room / Inspection"
          : activeTitle && `${activeTitle} open.`;

  const line =
    transient?.text ??
    (mode === "engineer" && stressed ? STRESS_LINE : undefined) ??
    windowLine ??
    (idle ? LONG_IDLE_LINE[mode] : undefined) ??
    IDLE_LINE[mode];
  const poke = POKE_LINE[mode];

  const className = "min-w-0 truncate px-2 text-center text-[11px]";

  // The Engineer readout is stable and not playful.
  if (!poke) return <span className={className}>{line}</span>;

  return (
    <button
      type="button"
      className={`${className} rounded hover:text-observatory-ink focus-visible:outline focus-visible:outline-1`}
      onClick={() => setTransient({ text: poke })}
    >
      {line}
    </button>
  );
}
