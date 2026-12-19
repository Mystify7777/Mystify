"use client";

import React, { useEffect, useRef, useState } from "react";
import { useChaosCount } from "@/components/shell/chaos";
import { SnapshotCard } from "@/components/shell/diagnostics";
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

const TERMINAL_LINE = "It noticed you opened this.";

export const IDLE_AFTER_MS = 30_000;
const TRANSIENT_MS = 3_000;
const PULSE_MS = 600;

// A signal dropout on hover: a character or two swap for a single frame.
// Recruiter's is brief and gentle; Explorer's is longer and stranger.
// Engineer's readout is a system readout, so it never glitches.
const GLITCH: Partial<
  Record<ObservatoryMode, { chars: string; count: number; ms: number }>
> = {
  recruiter: { chars: "#/_", count: 1, ms: 90 },
  explorer: { chars: "▓▒░╳§¤", count: 3, ms: 220 },
};

const HOVER_GLOW: Record<ObservatoryMode, string> = {
  recruiter: "hover:border-observatory-amber/50",
  explorer: "hover:border-observatory-violet/50",
  engineer: "hover:border-observatory-cyan/50",
};

/** Swaps up to `count` distinct non-space characters for ones from `chars`. */
export function glitchText(
  text: string,
  chars: string,
  count: number,
  random: () => number = Math.random,
) {
  const slots = [...text].flatMap((char, index) =>
    char === " " ? [] : [index],
  );
  // A partial shuffle: each pick removes a slot, so this always terminates.
  const picked = new Set<number>();
  for (let n = Math.min(count, slots.length); n > 0; n--) {
    picked.add(slots.splice(Math.floor(random() * slots.length), 1)[0]);
  }
  return [...text]
    .map((char, index) =>
      picked.has(index) ? chars[Math.floor(random() * chars.length)] : char,
    )
    .join("");
}

function motionIsReduced() {
  return (
    document.documentElement.dataset.motion === "reduced" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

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
  // The glitch belongs to the line it was made from, so a new line is never
  // covered by a stale one.
  const [glitched, setGlitched] = useState<{
    from: string;
    text: string;
  } | null>(null);
  const [pulsing, setPulsing] = useState(false);
  const [snapshot, setSnapshot] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  // The snapshot closes on Escape or a click elsewhere, like any popover.
  useEffect(() => {
    if (!snapshot) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSnapshot(false);
      buttonRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setSnapshot(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [snapshot]);

  // Leaving Engineer takes the snapshot with it.
  useEffect(() => {
    if (mode !== "engineer") setSnapshot(false);
  }, [mode]);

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
        ? activeWindowId === "terminal"
          ? TERMINAL_LINE
          : EXPLORING_LINE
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
  const glitch = GLITCH[mode];

  const className =
    "min-w-0 truncate rounded border border-transparent px-2 [@media(pointer:coarse)]:min-h-10 text-center text-[11px] transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-1";
  const later = (callback: () => void, ms: number) =>
    timers.current.push(window.setTimeout(callback, ms));

  // The Engineer readout is stable and not playful. Its click opens a short
  // snapshot of what this browser session can actually report.
  if (!poke) {
    return (
      <div ref={wrapRef} className="relative min-w-0">
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={snapshot}
          aria-haspopup="dialog"
          title="Session snapshot"
          className={`${className} ${HOVER_GLOW[mode]} hover:text-observatory-ink`}
          onClick={() => setSnapshot((open) => !open)}
        >
          {line}
        </button>
        {snapshot ? <SnapshotCard /> : null}
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-label={line}
      data-pulse={pulsing}
      className={`${className} ${HOVER_GLOW[mode]} hover:text-observatory-ink ${pulsing ? "motion-safe:animate-pulse" : ""}`}
      onMouseEnter={() => {
        if (!glitch || motionIsReduced()) return;
        setGlitched({
          from: line,
          text: glitchText(line, glitch.chars, glitch.count),
        });
        later(() => setGlitched(null), glitch.ms);
      }}
      onClick={() => {
        setTransient({ text: poke });
        setPulsing(true);
        later(() => setPulsing(false), PULSE_MS);
      }}
    >
      {glitched?.from === line ? glitched.text : line}
    </button>
  );
}
