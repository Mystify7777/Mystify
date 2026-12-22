"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSessionLog } from "@/components/shell/session-log";

/** Panel height as a share of the viewport. */
const MIN_PERCENT = 35;
const MAX_PERCENT = 70;
export const DEFAULT_PERCENT = 48;
const KEY_STEP = 5;
const PAGE_STEP = 10;
/** The status strip the panel sits on (h-9). */
const STRIP_PX = 36;

/** Room kept clear above the panel for the top bar. */
const TOP_CLEAR_PX = 56;
/** Gap between the panel and the dock it clears. */
const DOCK_GAP_PX = 4;
/** Tailwind's `sm`: below it the dock can be tall enough to cover the log. */
const NARROW_QUERY = "(max-width: 639px)";

/**
 * How far up from the screen bottom a narrow-screen panel must sit to clear
 * the dock, or null when the panel can stay on the status strip (wide
 * screens, or no dock on screen).
 */
function measureClearance(): number | null {
  if (!window.matchMedia?.(NARROW_QUERY).matches) return null;
  const dock = document.querySelector("[data-dock]");
  if (!dock) return null;
  const top = dock.getBoundingClientRect().top;
  if (!top) return null;
  const clearance = Math.ceil(window.innerHeight - top) + DOCK_GAP_PX;
  return Math.max(clearance, STRIP_PX);
}

const clamp = (value: number) =>
  Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, Math.round(value)));

export interface CloseOptions {
  /** Put focus back on the System Log button. False after an outside click. */
  restoreFocus: boolean;
}

/**
 * The System Log opened in passive mode: the session's own events, read-only,
 * newest last. It has no input and runs nothing; the Active Terminal is one
 * button away. Esc, the close button or a click outside dismiss it.
 */
export function PassiveLogPanel({
  opener,
  onClose,
  onOpenTerminal,
}: {
  /** The System Log button, so clicking it again is not an "outside" click. */
  opener: React.RefObject<HTMLElement | null>;
  onClose: (options: CloseOptions) => void;
  /** Given only where a Terminal exists to open. */
  onOpenTerminal?: () => void;
}) {
  const entries = useSessionLog((state) => state.entries);
  const [percent, setPercent] = useState(DEFAULT_PERCENT);
  const panelRef = useRef<HTMLElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const stuckToEnd = useRef(true);
  const [clearance, setClearance] = useState<number | null>(null);

  // On a narrow screen the dock stands over the lower part of the panel, so
  // the panel is lifted to sit on top of it instead.
  useLayoutEffect(() => {
    const measure = () => setClearance(measureClearance());
    measure();
    window.addEventListener("resize", measure);
    const dock = document.querySelector("[data-dock]");
    const observer =
      dock && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    if (dock) observer?.observe(dock);
    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, []);
  const bottom = clearance ?? STRIP_PX;

  useEffect(() => {
    logRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose({ restoreFocus: true });
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (opener.current?.contains(target)) return;
      onClose({ restoreFocus: false });
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, [onClose, opener]);

  // Follow new lines, unless the reader has scrolled up to look at older ones.
  useLayoutEffect(() => {
    const log = logRef.current;
    if (log && stuckToEnd.current) log.scrollTop = log.scrollHeight;
  }, [entries]);

  const resizeWithKeys = (event: React.KeyboardEvent) => {
    const next: Record<string, number> = {
      ArrowUp: percent + KEY_STEP,
      ArrowDown: percent - KEY_STEP,
      PageUp: percent + PAGE_STEP,
      PageDown: percent - PAGE_STEP,
      Home: MIN_PERCENT,
      End: MAX_PERCENT,
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    setPercent(clamp(next[event.key]));
  };

  const dragTo = (event: React.PointerEvent) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const available = window.innerHeight - event.clientY - bottom;
    setPercent(clamp((available / window.innerHeight) * 100));
  };

  const action =
    "min-h-8 rounded border border-observatory-cyan/40 px-3 text-observatory-cyan hover:border-observatory-cyan focus-visible:outline focus-visible:outline-1 focus-visible:outline-observatory-cyan";

  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-label="System log, read-only"
      style={{
        height: `${percent}vh`,
        bottom,
        maxHeight: `calc(100dvh - ${bottom + TOP_CLEAR_PX}px)`,
      }}
      data-clears-dock={clearance === null ? undefined : ""}
      className="fixed inset-x-0 z-[940] flex flex-col border-t border-observatory-cyan/40 bg-observatory-surface/95 font-mono text-xs text-observatory-muted shadow-[0_-12px_32px_rgba(0,0,0,0.45)] backdrop-blur"
    >
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize system log"
        aria-valuemin={MIN_PERCENT}
        aria-valuemax={MAX_PERCENT}
        aria-valuenow={percent}
        aria-valuetext={`${percent}% of the screen`}
        tabIndex={0}
        onKeyDown={resizeWithKeys}
        onPointerDown={(event) =>
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        onPointerMove={dragTo}
        className="group flex h-3 shrink-0 cursor-ns-resize touch-none items-center justify-center focus-visible:outline focus-visible:outline-1 focus-visible:outline-observatory-cyan"
      >
        <span className="h-0.5 w-10 rounded bg-observatory-cyan/40 group-hover:bg-observatory-cyan" />
      </div>

      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 pb-2">
        <p className="uppercase tracking-wider">
          <span className="text-observatory-cyan">System log</span>
          <span className="ml-2 text-observatory-muted">
            passive · read-only
          </span>
        </p>
        <div className="flex items-center gap-2">
          {onOpenTerminal ? (
            <button
              type="button"
              className={action}
              onClick={() => {
                onClose({ restoreFocus: false });
                onOpenTerminal();
              }}
            >
              Open Active Terminal →
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Close system log"
            className="min-h-8 min-w-8 rounded border border-white/10 hover:border-white/30 focus-visible:outline focus-visible:outline-1 focus-visible:outline-observatory-cyan"
            onClick={() => onClose({ restoreFocus: true })}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      </header>

      <div
        ref={logRef}
        role="log"
        aria-label="Session events"
        tabIndex={0}
        onScroll={(event) => {
          const el = event.currentTarget;
          stuckToEnd.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
        className={`min-h-0 flex-1 space-y-0.5 overflow-y-auto px-4 py-2 ${clearance === null ? "pb-20" : ""} focus-visible:outline focus-visible:outline-1 focus-visible:outline-observatory-cyan`}
      >
        {entries.length ? (
          entries.map((entry, index) => (
            <p key={index} className="whitespace-pre-wrap break-words">
              <span className="text-observatory-cyan/70">[{entry.at}]</span>{" "}
              <span className="text-observatory-ink">{entry.text}</span>
            </p>
          ))
        ) : (
          <p>No events recorded yet.</p>
        )}
      </div>
    </section>
  );
}
