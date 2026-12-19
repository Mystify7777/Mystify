"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DiagnosticsOverlay } from "@/components/shell/diagnostics";
import { ContextReadout } from "@/components/shell/context-readout";
import { Icon } from "@/components/shell/icons";
import { ModeSwitch } from "@/components/shell/mode-switch";
import { badgeCount, listable } from "@/components/shell/notification-model";
import { useChaosOff } from "@/components/shell/chaos";
import { NotificationPanel } from "@/components/shell/notification-panel";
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

// Recruiter's Profile button stays calm; the other two have a glow.
const PROFILE_HOVER: Record<ObservatoryMode, string> = {
  recruiter: "",
  explorer:
    "motion-safe:transition-shadow hover:shadow-[0_0_12px_rgba(155,127,212,0.55)]",
  engineer:
    "motion-safe:transition-shadow hover:shadow-[0_0_10px_rgba(0,212,255,0.45)]",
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

/** Re-reads the clock so notices age (fade at 10 minutes, go at 60). */
function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

/**
 * The bell: a badge for unread warnings and important notices, and a panel
 * listing everything still within its 60 minutes. Recruiter and Explorer mark
 * notices read when the panel opens; Engineer marks them by hand.
 */
function NotificationButton({ mode }: { mode: ObservatoryMode }) {
  const notifications = useObservatoryStore((state) => state.notifications);
  const clearNotification = useObservatoryStore(
    (state) => state.clearNotification,
  );
  const clearAll = useObservatoryStore((state) => state.clearAllNotifications);
  const markAllRead = useObservatoryStore(
    (state) => state.markAllNotificationsRead,
  );
  const prune = useObservatoryStore((state) => state.pruneNotifications);
  const [open, setOpen] = useState(false);
  const now = useNow();
  const panelRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const items = listable(notifications, now);
  const total = items.length;
  const fresh = badgeCount(notifications, now);

  useEffect(() => prune(now), [now, prune]);

  // Keep the panel on screen however far from the edge the bell sits.
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    if (!open) return;
    const left = panelRef.current?.getBoundingClientRect().left ?? 16;
    setShift(Math.max(0, 16 - left + shift));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, total]);

  const toggle = () => {
    if (!open && mode !== "engineer") markAllRead();
    setOpen((value) => !value);
  };

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        buttonRef.current?.focus();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-label={`Notifications: ${fresh ? `${fresh} new` : total ? "no new" : "none"}`}
        title={mode === "engineer" ? items[0]?.message : undefined}
        className={ICON_BUTTON}
        onClick={toggle}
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
        <div style={{ transform: `translateX(${shift}px)` }}>
          <NotificationPanel
            ref={panelRef}
            mode={mode}
            items={items}
            now={now}
            onDismiss={(id) => {
              clearNotification(id);
              panelRef.current?.focus();
            }}
            onClearAll={() => {
              clearAll();
              panelRef.current?.focus();
            }}
            onMarkAllRead={markAllRead}
          />
        </div>
      ) : null}
    </div>
  );
}

export function StatusBar({ onTogglePalette, onOpenProfile }: StatusBarProps) {
  const mode = useObservatoryStore((state) => state.mode);
  const [time, setTime] = useState<Date | null>(null);
  const [hour12, setHour12] = useState(false);
  const [diagnostics, setDiagnostics] = useState(false);
  const toggleDiagnostics = () => setDiagnostics((value) => !value);

  // The clock follows the system's 12 or 24 hour preference until clicked.
  useEffect(() => {
    setHour12(
      new Intl.DateTimeFormat([], { hour: "numeric" }).resolvedOptions()
        .hour12 === true,
    );
  }, []);

  useEffect(() => {
    setTime(new Date());
    const timer = window.setInterval(() => setTime(new Date()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const readoutOff = useChaosOff("readout");
  const connectionOff = useChaosOff("connection");
  const fpsOff = useChaosOff("fps");
  const notificationsOff = useChaosOff("notifications");
  const paletteOff = useChaosOff("palette");
  const motion = useMotionPreference();
  const motionToggle = (
    <MotionToggle
      reduced={motion.reduced}
      system={motion.system}
      onToggle={motion.toggle}
    />
  );

  const search =
    mode && onTogglePalette && !paletteOff ? (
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
    <>
      <header
        data-chrome-zone="top"
        className="sticky top-0 z-[900] grid h-8 [@media(pointer:coarse)]:h-10 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-white/10 bg-observatory-panel/95 px-2 font-mono text-[11px] text-observatory-muted backdrop-blur sm:px-4 lg:grid-cols-[minmax(max-content,1fr)_minmax(0,2fr)_minmax(max-content,1fr)]"
      >
        <style>{REDUCED_MOTION_CSS}</style>
        <div className="flex h-full items-center gap-2">
          <button
            type="button"
            aria-label="Mystify Observatory: reload"
            className={`whitespace-nowrap rounded px-1 text-sm italic [@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:min-w-11  text-observatory-ink/80 motion-safe:transition-transform motion-safe:hover:scale-[1.04] hover:drop-shadow-[0_0_6px_currentColor] focus-visible:outline focus-visible:outline-1 ${LOGO_HOVER[mode ?? "recruiter"]}`}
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
          {mode && !readoutOff ? <ContextReadout mode={mode} /> : null}
        </div>

        <div className="col-start-3 flex h-full items-center justify-end gap-1">
          {mode === "recruiter" || mode === "explorer" ? (
            <WeatherReadout />
          ) : null}
          {mode === "engineer" ? (
            <>
              {connectionOff ? null : <ConnectivityIndicator />}
              {fpsOff ? null : (
                <FpsCounter
                  pressed={diagnostics}
                  onToggle={toggleDiagnostics}
                />
              )}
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
              <DebugToggle active={diagnostics} onToggle={toggleDiagnostics} />
              {motionToggle}
            </>
          ) : null}
          {mode && !notificationsOff ? (
            <NotificationButton mode={mode} />
          ) : null}
          {mode && onOpenProfile ? (
            <button
              type="button"
              aria-label="Open profile"
              title="About me"
              className={`${ICON_BUTTON} ${PROFILE_HOVER[mode]}`}
              onClick={onOpenProfile}
            >
              <Icon name="profile" />
            </button>
          ) : null}
          <button
            type="button"
            title={`Switch to ${hour12 ? "24" : "12"}-hour time`}
            className="h-7 [@media(pointer:coarse)]:h-10 whitespace-nowrap rounded px-1 hover:text-observatory-ink focus-visible:outline focus-visible:outline-1"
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
      {/* Holds the bar's place while it is out of the flow (auto-hide), so the
          page below does not jump. Shown by CSS only in that state. */}
      <div
        aria-hidden="true"
        data-chrome-spacer
        className="hidden h-8 [@media(pointer:coarse)]:h-10"
      />
      {mode === "engineer" && diagnostics ? <DiagnosticsOverlay /> : null}
    </>
  );
}
