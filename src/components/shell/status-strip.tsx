"use client";

import React, { useEffect, useState } from "react";
import { MODE_GATEWAY_CONTENT } from "@/components/modes/mode-gateway";
import { MODE_TEXT } from "@/components/shell/mode-accent";
import { useSessionTime } from "@/components/shell/session";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";
import packageJson from "../../../package.json";

export const STRIP_HIDE_AFTER_MS = 5_000;
export const AMBIENT_LOG_MS = 12_000;
const REVEAL_ZONE_PX = 96;

interface LogEntry {
  text: string;
  /** Null for the opening line, which is not an event. */
  at: string | null;
}

type StoreState = ReturnType<typeof useObservatoryStore.getState>;

/** The one line describing what changed between two store states, if any. */
function describeChange(state: StoreState, previous: StoreState) {
  if (state.mode !== previous.mode && state.mode) {
    return `Perspective switched to ${MODE_GATEWAY_CONTENT[state.mode].title}.`;
  }
  if (state.notifications.length > previous.notifications.length) {
    return state.notifications[0]?.message;
  }
  for (const item of state.windows) {
    const before = previous.windows.find((other) => other.id === item.id);
    if (!before?.isOpen && item.isOpen) return `${item.title} opened.`;
    if (before && !before.isMinimized && item.isMinimized) {
      return `${item.title} minimized.`;
    }
    if (before?.isMinimized && !item.isMinimized) {
      return `${item.title} restored.`;
    }
  }
  const closed = previous.windows.find(
    (item) => !state.windows.some((other) => other.id === item.id),
  );
  if (closed) return `${closed.title} closed.`;
  if (state.activeWindowId !== previous.activeWindowId) {
    const focused = state.windows.find(
      (item) => item.id === state.activeWindowId,
    );
    if (focused) return `${focused.title} focused.`;
  }
  return undefined;
}

function useSessionLog(): LogEntry {
  const [entry, setEntry] = useState<LogEntry>({
    text: "Interface ready. Awaiting input...",
    at: null,
  });

  useEffect(() => {
    const record = (text: string) =>
      setEntry({ text, at: new Date().toTimeString().slice(0, 8) });
    const online = () => record("Connection restored.");
    const offline = () => record("Connection lost.");
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    const unsubscribe = useObservatoryStore.subscribe((state, previous) => {
      const text = describeChange(state, previous);
      if (text) record(text);
    });
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      unsubscribe();
    };
  }, []);

  return entry;
}

/** Recruiter: one slow line, rotating through things that are true now. */
function AmbientLog({
  activeTitle,
  secure,
  sessionTime,
}: {
  activeTitle: string | undefined;
  secure: boolean;
  sessionTime: string;
}) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    setStep(0);
    const timer = window.setInterval(
      () => setStep((value) => value + 1),
      AMBIENT_LOG_MS,
    );
    return () => window.clearInterval(timer);
  }, [activeTitle]);

  const lines = [
    activeTitle
      ? `${activeTitle} module loaded.`
      : "Interface ready. Awaiting input...",
    ...(secure ? ["Secure connection established."] : []),
    `Session time: ${sessionTime}`,
  ];

  return (
    <p className="min-w-0 flex-1 truncate">
      <span aria-hidden="true" className="text-observatory-amber">
        ●{" "}
      </span>
      {lines[step % lines.length]}
    </p>
  );
}

/** Explorer: reacts to activity, with ambient dots and the hint slot. */
function ObservantLog({ entry }: { entry: LogEntry }) {
  return (
    <>
      <p className="min-w-0 flex-1 truncate">
        <span className="text-observatory-violet">[observatory]</span>{" "}
        {entry.at ? entry.text : "visitor detected."}
      </p>
      <span aria-hidden="true" className="flex gap-3">
        {["0ms", "700ms", "1300ms"].map((delay) => (
          <span
            key={delay}
            data-pulse-dot
            style={{ animationDelay: delay }}
            className="h-1.5 w-1.5 rounded-full bg-observatory-violet/60 motion-safe:animate-pulse"
          />
        ))}
      </span>
      <button
        type="button"
        aria-label="Hint (none available yet)"
        aria-disabled="true"
        title="No hints yet. The assistant isn't built."
        className="rounded px-1 opacity-60 focus-visible:outline focus-visible:outline-1"
      >
        ◎
      </button>
    </>
  );
}

/** Engineer: segmented readout of real session signals. */
function EngineerReadout({
  entry,
  secure,
  sessionTime,
}: {
  entry: LogEntry;
  secure: boolean | null;
  sessionTime: string;
}) {
  const segment = "border-l border-white/10 pl-3 whitespace-nowrap";
  const label = "uppercase tracking-wider";

  return (
    <>
      <p className="min-w-0 flex-1 truncate text-observatory-cyan">
        <span className={`${label} hidden sm:inline`}>System log</span>{" "}
        <span className="text-observatory-ink">
          {entry.at ? `[${entry.at}] ` : ""}
          {entry.text}
        </span>
      </p>
      <p className={`${segment} hidden md:block`}>
        <span className={label}>Visitor</span>{" "}
        <span className="text-observatory-ink">
          {MODE_GATEWAY_CONTENT.engineer.title} (your choice)
        </span>
      </p>
      <p className={`${segment} hidden lg:block`}>
        <span className={label}>Connection</span>{" "}
        <span className="text-observatory-ink">
          {secure === null ? "Checking..." : secure ? "HTTPS" : "Not encrypted"}
        </span>
      </p>
      <p className={segment}>
        <span className={label}>Session</span>{" "}
        <span className="text-observatory-ink">{sessionTime}</span>
      </p>
    </>
  );
}

/**
 * Bottom log strip. Every value is something this browser actually knows. It
 * fades out in Recruiter and Explorer until the pointer nears the bottom edge,
 * and stays put in Engineer.
 */
export function StatusStrip({
  mode,
  startedAt,
}: {
  mode: ObservatoryMode;
  startedAt: number | null;
}) {
  const activeTitle = useObservatoryStore(
    (state) =>
      state.windows.find(
        (window) =>
          window.id === state.activeWindowId &&
          window.isOpen &&
          !window.isMinimized,
      )?.title,
  );
  const sessionTime = useSessionTime(startedAt);
  const entry = useSessionLog();
  const [secure, setSecure] = useState<boolean | null>(null);
  const [quiet, setQuiet] = useState(false);
  const autoHides = mode !== "engineer";

  useEffect(() => setSecure(window.location.protocol === "https:"), []);

  // Tells the dock and windows to leave room even where the strip is compact.
  useEffect(() => {
    if (autoHides) return;
    document.documentElement.dataset.strip = "always";
    return () => {
      delete document.documentElement.dataset.strip;
    };
  }, [autoHides]);

  useEffect(() => {
    setQuiet(false);
    if (!autoHides) return;
    let timer = window.setTimeout(() => setQuiet(true), STRIP_HIDE_AFTER_MS);
    const reveal = (event: PointerEvent) => {
      if (window.innerHeight - event.clientY > REVEAL_ZONE_PX) return;
      setQuiet(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setQuiet(true), STRIP_HIDE_AFTER_MS);
    };
    window.addEventListener("pointermove", reveal);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", reveal);
    };
  }, [autoHides, mode, activeTitle]);

  return (
    <footer
      aria-label="Session status"
      data-quiet={quiet}
      data-mode={mode}
      className={`fixed inset-x-0 bottom-0 z-[950] h-9 items-center gap-3 border-t border-white/10 bg-observatory-panel px-2 font-mono text-[10px] text-observatory-muted transition-opacity duration-observatory focus-within:opacity-100 motion-reduce:transition-none sm:px-4 ${autoHides ? "hidden [@media(min-width:640px)_and_(min-height:501px)]:flex" : "flex"} ${quiet ? "opacity-0" : "opacity-100"}`}
    >
      {mode === "recruiter" ? (
        <AmbientLog
          activeTitle={activeTitle}
          secure={secure === true}
          sessionTime={sessionTime}
        />
      ) : mode === "explorer" ? (
        <ObservantLog entry={entry} />
      ) : (
        <EngineerReadout
          entry={entry}
          secure={secure}
          sessionTime={sessionTime}
        />
      )}
      <span
        className={`${MODE_TEXT[mode]} opacity-60`}
        title="Portfolio version"
      >
        v{packageJson.version}
      </span>
    </footer>
  );
}
