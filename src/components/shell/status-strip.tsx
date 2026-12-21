"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { MODE_GATEWAY_CONTENT } from "@/components/modes/mode-gateway";
import { MODE_TEXT } from "@/components/shell/mode-accent";
import {
  PassiveLogPanel,
  type CloseOptions,
} from "@/components/shell/passive-log-panel";
import {
  useSessionLog,
  useSessionLogRecorder,
} from "@/components/shell/session-log";
import { useChaosOff } from "@/components/shell/chaos";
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

const OPENING_LINE: LogEntry = {
  text: "Interface ready. Awaiting input...",
  at: null,
};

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
function ObservantLog({
  entry,
  onOpenAssistant,
}: {
  entry: LogEntry;
  /** Given only where the Assistant exists to open. */
  onOpenAssistant?: () => void;
}) {
  const hintClass =
    "rounded px-1 focus-visible:outline focus-visible:outline-1";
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
      {onOpenAssistant ? (
        <button
          type="button"
          aria-label="Hint: open the Assistant"
          title="Open the Assistant"
          onClick={onOpenAssistant}
          className={`${hintClass} hover:text-observatory-ink [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:min-w-9 [@media(pointer:coarse)]:items-center [@media(pointer:coarse)]:justify-center`}
        >
          ◎
        </button>
      ) : (
        <button
          type="button"
          aria-label="Hint (none available yet)"
          aria-disabled="true"
          title="No hints yet."
          className={`${hintClass} opacity-60`}
        >
          ◎
        </button>
      )}
    </>
  );
}

/** Engineer: segmented readout of real session signals. */
function EngineerReadout({
  logOpen,
  onToggleLog,
  logButtonRef,
  entry,
  secure,
  sessionTime,
}: {
  logOpen: boolean;
  onToggleLog: () => void;
  logButtonRef: React.RefObject<HTMLButtonElement | null>;
  entry: LogEntry;
  secure: boolean | null;
  sessionTime: string;
}) {
  const segment = "border-l border-white/10 pl-3 whitespace-nowrap";
  const label = "uppercase tracking-wider";

  const log = (
    <>
      {/* Always in the name; shown only where there is room, so a phone's
          voice-control user can say what they see and still reach it. */}
      <span className={`${label} sr-only sm:not-sr-only`}>System log</span>{" "}
      <span className="text-observatory-ink">
        {entry.at ? `[${entry.at}] ` : ""}
        {entry.text}
      </span>
    </>
  );
  const logClass = "min-w-0 flex-1 truncate text-observatory-cyan";

  return (
    <>
      <button
        ref={logButtonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={logOpen}
        title="Open the system log"
        className={`${logClass} rounded text-left [@media(pointer:coarse)]:py-2.5 hover:text-observatory-ink focus-visible:outline focus-visible:outline-1`}
        onClick={onToggleLog}
      >
        {log}
      </button>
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
  onOpenTerminal,
  onOpenAssistant,
}: {
  mode: ObservatoryMode;
  startedAt: number | null;
  /** Given only where a Terminal exists to open. */
  onOpenTerminal?: () => void;
  /** Given only where the Assistant exists to open (the Explorer hint). */
  onOpenAssistant?: () => void;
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
  useSessionLogRecorder();
  const entry: LogEntry =
    useSessionLog((state) => state.entries[state.entries.length - 1]) ??
    OPENING_LINE;
  const [secure, setSecure] = useState<boolean | null>(null);
  const [quiet, setQuiet] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const logButtonRef = useRef<HTMLButtonElement>(null);
  const autoHides = mode !== "engineer";
  const switchedOff = useChaosOff("strip");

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

  // The log belongs to Engineer; leaving the mode closes it.
  useEffect(() => {
    if (mode !== "engineer") setLogOpen(false);
  }, [mode]);

  const closeLog = useCallback(({ restoreFocus }: CloseOptions) => {
    setLogOpen(false);
    if (restoreFocus) logButtonRef.current?.focus();
  }, []);

  // The recorder above keeps running: only the readout goes away.
  if (switchedOff) return null;

  return (
    <>
      <footer
        data-chrome-zone="bottom"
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
          <ObservantLog entry={entry} onOpenAssistant={onOpenAssistant} />
        ) : (
          <EngineerReadout
            logOpen={logOpen}
            onToggleLog={() => setLogOpen((open) => !open)}
            logButtonRef={logButtonRef}
            entry={entry}
            secure={secure}
            sessionTime={sessionTime}
          />
        )}
        <span
          className={`${MODE_TEXT[mode]} opacity-75`}
          title="Portfolio version"
        >
          v{packageJson.version}
        </span>
      </footer>
      {mode === "engineer" && logOpen ? (
        <PassiveLogPanel
          opener={logButtonRef}
          onClose={closeLog}
          onOpenTerminal={onOpenTerminal}
        />
      ) : null}
    </>
  );
}
