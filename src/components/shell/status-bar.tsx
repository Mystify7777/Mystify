"use client";

import React, { useEffect, useState } from "react";
import { ContextReadout } from "@/components/shell/context-readout";
import { Icon } from "@/components/shell/icons";
import { MODE_TEXT } from "@/components/shell/mode-accent";
import { ModeSwitch } from "@/components/shell/mode-switch";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * Stable first render. The server and the first client render must produce the
 * same markup, so the clock starts as a fixed placeholder (same width as a real
 * HH:MM value) and the real time is filled in after mount.
 */
export const STATUS_BAR_TIME_PLACEHOLDER = "--:--";

const ICON_BUTTON =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-white/5 hover:text-observatory-ink focus-visible:outline focus-visible:outline-1";

interface StatusBarProps {
  onTogglePalette?: () => void;
  onOpenProfile?: () => void;
}

function NotificationButton() {
  const mode = useObservatoryStore((state) => state.mode);
  const notifications = useObservatoryStore((state) => state.notifications);
  const [open, setOpen] = useState(false);
  const count = notifications.length;

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Notifications: ${count || "none"}`}
        className={ICON_BUTTON}
        onClick={() => setOpen((value) => !value)}
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${count ? `bg-current ${MODE_TEXT[mode ?? "recruiter"]}` : "border border-current"}`}
        />
      </button>
      {open ? (
        <p
          role="status"
          className="absolute right-0 top-9 z-[1150] w-48 rounded-xl border border-white/10 bg-observatory-elevated p-3 shadow-2xl"
        >
          {count
            ? `${count} open ${count === 1 ? "notice" : "notices"}, listed below.`
            : "No new notifications."}
        </p>
      ) : null}
    </div>
  );
}

export function StatusBar({ onTogglePalette, onOpenProfile }: StatusBarProps) {
  const mode = useObservatoryStore((state) => state.mode);
  const [time, setTime] = useState<Date | null>(null);
  const [hour12, setHour12] = useState(false);

  useEffect(() => {
    setTime(new Date());
    const timer = window.setInterval(() => setTime(new Date()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-[900] grid h-10 grid-cols-[auto_1fr_auto] items-center gap-2 border-b border-white/10 bg-observatory-panel/95 px-2 font-mono text-[11px] text-observatory-muted backdrop-blur sm:px-4">
      <div className="flex h-full items-center gap-2">
        <button
          type="button"
          aria-label="Mystify Observatory: reload"
          className="flex items-center gap-2 whitespace-nowrap rounded px-1 text-observatory-ink hover:text-observatory-amber focus-visible:outline focus-visible:outline-1"
          onClick={() => window.location.reload()}
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded-full border border-observatory-amber/60 italic text-observatory-amber"
          >
            My
          </span>
          <span className="hidden lg:inline">Mystify Observatory</span>
        </button>
        <ModeSwitch />
      </div>

      <div className="hidden min-w-0 justify-center min-[500px]:flex">
        {mode ? <ContextReadout mode={mode} /> : null}
      </div>

      <div className="col-start-3 flex h-full items-center gap-1">
        {mode && onTogglePalette ? (
          <button
            type="button"
            aria-label="Search"
            title="Looking for something?"
            className={ICON_BUTTON}
            onClick={onTogglePalette}
          >
            <Icon name="search" />
          </button>
        ) : null}
        {mode ? <NotificationButton /> : null}
        {mode && onOpenProfile ? (
          <button
            type="button"
            aria-label="Open profile"
            title="About me"
            className={ICON_BUTTON}
            onClick={onOpenProfile}
          >
            <Icon name="profile" />
          </button>
        ) : null}
        <button
          type="button"
          title={`Switch to ${hour12 ? "24" : "12"}-hour time`}
          className="h-8 whitespace-nowrap rounded px-1 hover:text-observatory-ink focus-visible:outline focus-visible:outline-1"
          onClick={() => setHour12((value) => !value)}
        >
          {time
            ? time.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12,
              })
            : STATUS_BAR_TIME_PLACEHOLDER}
        </button>
      </div>
    </header>
  );
}
