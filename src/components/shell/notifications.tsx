"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  MAX_TOASTS,
  TOAST_MS,
  wantsToast,
} from "@/components/shell/notification-model";
import type { ShellNotification } from "@/components/shell/types";
import { useObservatoryStore } from "@/state/use-observatory-store";

const FADE_MS = 300;

function Toast({
  item,
  onDone,
}: {
  item: ShellNotification;
  onDone: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const [fading, setFading] = useState(false);
  // The parent passes a new function every render; the timers must not restart.
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  // Five seconds on screen, then a 300ms fade. Hover or focus holds it.
  useEffect(() => {
    if (paused) return;
    const fade = window.setTimeout(() => setFading(true), TOAST_MS);
    const done = window.setTimeout(() => doneRef.current(), TOAST_MS + FADE_MS);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(done);
      setFading(false);
    };
  }, [paused]);

  return (
    <div
      role="status"
      className={`pointer-events-auto flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-observatory-panel/95 p-3 shadow-xl backdrop-blur transition-opacity duration-300 motion-reduce:transition-none ${
        fading ? "opacity-0" : "opacity-100"
      }`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <p className="text-sm text-observatory-ink">{item.message}</p>
      <button
        type="button"
        aria-label="Dismiss notification"
        className="font-mono text-xs text-observatory-muted hover:text-observatory-ink focus-visible:outline focus-visible:outline-1"
        onClick={onDone}
      >
        ×
      </button>
    </div>
  );
}

/**
 * Toasts for important notices only, bottom-right above the dock, at most
 * three. Closing a toast leaves the notice in the bell's panel. Notices that
 * already existed when this mounted do not toast.
 */
export function Notifications() {
  const notifications = useObservatoryStore((state) => state.notifications);
  const [shown, setShown] = useState<string[]>([]);
  const announced = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (announced.current === null) {
      announced.current = new Set(notifications.map((item) => item.id));
      return;
    }
    const fresh = notifications
      .filter((item) => wantsToast(item) && !announced.current!.has(item.id))
      .map((item) => item.id);
    notifications.forEach((item) => announced.current!.add(item.id));
    if (fresh.length > 0) {
      // Oldest first, so the newest sits at the bottom and the oldest is
      // the one pushed out.
      setShown((current) =>
        [...current, ...fresh.reverse()].slice(-MAX_TOASTS),
      );
    }
  }, [notifications]);

  const toasts = shown
    .map((id) => notifications.find((item) => item.id === id))
    .filter((item): item is ShellNotification => item !== undefined);
  if (toasts.length === 0) return null;

  return (
    <aside
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-[calc(var(--shell-bottom,5rem)+1rem)] right-4 z-[1100] flex w-[min(90vw,360px)] flex-col gap-2"
    >
      {toasts.map((item) => (
        <Toast
          key={item.id}
          item={item}
          onDone={() =>
            setShown((current) => current.filter((id) => id !== item.id))
          }
        />
      ))}
    </aside>
  );
}
