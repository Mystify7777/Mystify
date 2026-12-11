"use client";

import React, { useEffect, useState } from "react";
import { ContextReadout } from "@/components/shell/context-readout";
import { Icon } from "@/components/shell/icons";
import { ModeSwitch } from "@/components/shell/mode-switch";
import {
  REDUCED_MOTION_CSS,
  useMotionPreference,
} from "@/components/shell/motion-preference";
import {
  ConnectivityIndicator,
  DebugToggle,
  DiscoveryIndicator,
  FpsCounter,
  ICON_BUTTON,
  MotionToggle,
  ObservatoryPulse,
  WeatherReadout,
} from "@/components/shell/status-bar-controls";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * Stable first render. The server and the first client render must produce the
 * same markup, so the clock starts as a fixed placeholder (same width as a real
 * HH:MM value) and the real time is filled in after mount.
 */
export const STATUS_BAR_TIME_PLACEHOLDER = "--:--";

const LOGO_HOVER: Record<ObservatoryMode, string> = {
  recruiter: "hover:text-observatory-amber",
  explorer: "hover:text-observatory-violet",
  engineer: "hover:text-observatory-cyan",
};

const SEARCH_TOOLTIP: Record<ObservatoryMode, string> = {
  recruiter: "Looking for something?",
  explorer: "Looking for something?",
  engineer: "Search actions",
};

interface StatusBarProps {
  onTogglePalette?: () => void;
  onOpenProfile?: () => void;
}

/**
 * Reads the store's notifications. "Seen" is only which ones this bar has
 * already shown a marker for; nothing about the notices themselves is copied.
 */
function NotificationButton({ mode }: { mode: ObservatoryMode }) {
  const notifications = useObservatoryStore((state) => state.notifications);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const total = notifications.length;
  const fresh = notifications.filter((item) => !seen.has(item.id)).length;

  const markSeen = () => setSeen(new Set(notifications.map((item) => item.id)));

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
        aria-label={`Notifications: ${fresh ? `${fresh} new` : total ? "no new" : "none"}`}
        title={mode === "engineer" ? notifications[0]?.message : undefined}
        className={ICON_BUTTON}
        onClick={() => {
          markSeen();
          setOpen((value) => !value);
        }}
      >
        {fresh === 0 ? (
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full border border-current"
          />
        ) : mode === "recruiter" ? (
          <span
            aria-hidden="true"
            data-badge="dot"
            className="h-2 w-2 rounded-full bg-observatory-amber"
          />
        ) : (
          <span
            aria-hidden="true"
            data-badge="count"
            className={`min-w-4 rounded-full px-1 text-[10px] leading-4 ${
              mode === "explorer"
                ? "bg-observatory-violet text-observatory-surface"
                : "border border-observatory-cyan text-observatory-cyan"
            }`}
          >
            {fresh}
          </span>
        )}
      </button>
      {open ? (
        <p
          role="status"
          className="absolute right-0 top-8 z-[1150] w-48 rounded-xl border border-white/10 bg-observatory-elevated p-3 shadow-2xl"
        >
          {total
            ? `${total} open ${total === 1 ? "notice" : "notices"}, listed below.`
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

  const motion = useMotionPreference();
  const motionToggle = (
    <MotionToggle
      reduced={motion.reduced}
      system={motion.system}
      onToggle={motion.toggle}
    />
  );

  const search =
    mode && onTogglePalette ? (
      <button
        type="button"
        aria-label="Search"
        title={SEARCH_TOOLTIP[mode]}
        className={ICON_BUTTON}
        onClick={onTogglePalette}
      >
        <Icon name="search" />
      </button>
    ) : null;

  return (
    <header className="sticky top-0 z-[900] grid h-8 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-white/10 bg-observatory-panel/95 px-2 font-mono text-[11px] text-observatory-muted backdrop-blur sm:px-4 lg:grid-cols-[minmax(max-content,1fr)_minmax(0,2fr)_minmax(max-content,1fr)]">
      <style>{REDUCED_MOTION_CSS}</style>
      <div className="flex h-full items-center gap-2">
        <button
          type="button"
          aria-label="Mystify Observatory: reload"
          className={`whitespace-nowrap rounded px-1 text-sm italic text-observatory-ink/80 hover:drop-shadow-[0_0_6px_currentColor] focus-visible:outline focus-visible:outline-1 ${LOGO_HOVER[mode ?? "recruiter"]}`}
          onClick={() => window.location.reload()}
        >
          <span aria-hidden="true" className="min-[500px]:hidden">
            My
          </span>
          <span aria-hidden="true" className="hidden min-[500px]:inline">
            Mystify
          </span>
        </button>
        <ModeSwitch />
      </div>

      <div className="hidden min-w-0 justify-center min-[500px]:flex">
        {mode ? <ContextReadout mode={mode} /> : null}
      </div>

      <div className="col-start-3 flex h-full items-center justify-end gap-1">
        {mode === "recruiter" || mode === "explorer" ? (
          <WeatherReadout />
        ) : null}
        {mode === "engineer" ? (
          <>
            <ConnectivityIndicator />
            <FpsCounter />
          </>
        ) : null}
        {search}
        {mode === "explorer" ? (
          <>
            <DiscoveryIndicator />
            <ObservatoryPulse />
            {motionToggle}
          </>
        ) : null}
        {mode === "engineer" ? (
          <>
            <DebugToggle />
            {motionToggle}
          </>
        ) : null}
        {mode ? <NotificationButton mode={mode} /> : null}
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
          className="h-7 whitespace-nowrap rounded px-1 hover:text-observatory-ink focus-visible:outline focus-visible:outline-1"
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
