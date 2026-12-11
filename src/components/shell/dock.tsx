"use client";

import React, { useEffect, useRef, useState } from "react";
import { MODE_GATEWAY_CONTENT } from "@/components/modes/mode-gateway";
import { Icon, type IconName } from "@/components/shell/icons";
import { MODE_TEXT } from "@/components/shell/mode-accent";
import type { WindowId } from "@/components/shell/types";
import { useObservatoryStore } from "@/state/use-observatory-store";

interface DockProps {
  /** Pinned Projects entry. It stands in for that window's own dock button. */
  projects?: { windowId: WindowId; onOpen: () => void };
  /** Pinned registry apps. Each stands in for that window's own dock button. */
  apps?: readonly { windowId: WindowId; title: string; onOpen: () => void }[];
  /** Shows the Engine Room surface. It opens only in Engineer mode. */
  onOpenEngineRoom?: () => void;
  onOpenPalette?: () => void;
}

const BUTTON =
  "relative flex min-h-12 min-w-0 shrink-0 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1 pb-1.5 font-mono text-[10px] max-[359px]:text-[9px] sm:min-w-14 sm:px-2 transition duration-observatory focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-amber";
const AVAILABLE =
  "text-observatory-ink/80 hover:bg-white/5 hover:text-observatory-ink";
const ACTIVE = "bg-white/10 text-observatory-ink";
// Dimmed but still legible; phones show only what can be opened.
const BLOCKED = "hidden text-observatory-muted/70 hover:bg-white/5 sm:flex";

// In the locked design but not built. Listed so the gap is visible, never
// presented as working.
const NOT_BUILT = [
  { id: "terminal", title: "Terminal" },
  { id: "assistant", title: "Assistant" },
  { id: "trash", title: "Trash" },
] as const;

const ICON_FOR: Record<string, IconName> = {
  projects: "projects",
  profile: "profile",
  lab: "lab",
  certifications: "credentials",
};

// Dock order from the wireframe.
const ORDER = [
  "profile",
  "projects",
  "engine-room",
  "terminal",
  "lab",
  "certifications",
  "assistant",
  "trash",
];

type Notice = "engine-room" | (typeof NOT_BUILT)[number]["title"];

function Dot({ state }: { state: "active" | "open" | "none" }) {
  if (state === "none") return null;
  return (
    <span
      aria-hidden="true"
      data-dot={state}
      className={`absolute bottom-0.5 h-1 rounded-full bg-current ${state === "active" ? "w-3" : "w-1 opacity-60"}`}
    />
  );
}

export function Dock({
  projects,
  apps = [],
  onOpenEngineRoom,
  onOpenPalette,
}: DockProps) {
  const mode = useObservatoryStore((state) => state.mode);
  const setMode = useObservatoryStore((state) => state.setMode);
  const windows = useObservatoryStore((state) => state.windows);
  const activeWindowId = useObservatoryStore((state) => state.activeWindowId);
  const restoreWindow = useObservatoryStore((state) => state.restoreWindow);
  const focusWindow = useObservatoryStore((state) => state.focusWindow);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => setNotice(null), [mode]);
  useEffect(() => {
    if (notice) noticeRef.current?.querySelector("button")?.focus();
  }, [notice]);

  const explain = (next: Notice) => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setNotice(next);
  };
  const dismiss = () => {
    setNotice(null);
    openerRef.current?.focus();
  };

  const pinned = [
    ...(projects
      ? [
          {
            windowId: projects.windowId,
            title: "Projects",
            onOpen: projects.onOpen,
          },
        ]
      : []),
    ...apps,
  ];
  const pinnedIds = new Set<WindowId>(pinned.map((item) => item.windowId));
  const otherWindows = windows.filter(
    (window) => window.isOpen && !pinnedIds.has(window.id),
  );
  const hasLaunchers = pinned.length > 0 || Boolean(onOpenPalette);
  const anyWindowShowing = windows.some(
    (window) => window.isOpen && !window.isMinimized,
  );
  const accent = mode ? MODE_TEXT[mode] : "";

  const stateOf = (id: WindowId) => {
    const open = windows.find((window) => window.id === id && window.isOpen);
    if (!open) return "none";
    return id === activeWindowId && !open.isMinimized ? "active" : "open";
  };

  const entry = (id: string) => {
    const app = pinned.find((item) => item.windowId === id);
    if (app) {
      const state = stateOf(app.windowId);
      return (
        <button
          key={id}
          type="button"
          data-state={state === "none" ? "idle" : state}
          className={`${BUTTON} ${state === "active" ? `${ACTIVE} ${accent}` : AVAILABLE}`}
          onClick={() => {
            setNotice(null);
            app.onOpen();
          }}
        >
          <Icon name={ICON_FOR[id] ?? "grid"} />
          {app.title}
          <Dot state={state} />
        </button>
      );
    }
    if (!hasLaunchers || !mode) return null;
    if (id === "engine-room" && onOpenEngineRoom) {
      const available = mode === "engineer";
      const active = available && !anyWindowShowing;
      return (
        <button
          key={id}
          type="button"
          data-state={available ? (active ? "active" : "idle") : "restricted"}
          aria-disabled={available ? undefined : true}
          title={available ? undefined : "Available in Engineer mode"}
          className={`${BUTTON} ${!available ? BLOCKED : active ? `${ACTIVE} ${accent}` : AVAILABLE}`}
          onClick={() =>
            available ? onOpenEngineRoom() : explain("engine-room")
          }
        >
          <Icon name="engine" />
          Engine Room
          <Dot state={active ? "active" : "none"} />
        </button>
      );
    }
    const missing = NOT_BUILT.find((item) => item.id === id);
    if (!missing) return null;
    return (
      <button
        key={id}
        type="button"
        data-state="unavailable"
        aria-disabled="true"
        title="Not built yet"
        className={`${BUTTON} ${BLOCKED} border border-dashed border-white/10`}
        onClick={() => explain(missing.title)}
      >
        <Icon name={missing.id} />
        {missing.title}
      </button>
    );
  };

  return (
    <>
      {notice ? (
        <div
          ref={noticeRef}
          role="dialog"
          aria-label="Not available here"
          className="fixed bottom-[calc(var(--dock-offset,0.5rem)+4.5rem)] left-1/2 z-[1050] w-[min(18rem,calc(100vw-2rem))] -translate-x-1/2 space-y-3 rounded-xl border border-white/10 bg-observatory-elevated p-4 text-center text-xs shadow-2xl"
          onKeyDown={(event) => {
            if (event.key === "Escape") dismiss();
          }}
        >
          <p>
            {notice === "engine-room"
              ? `Engine Room is available in ${MODE_GATEWAY_CONTENT.engineer.title} mode.`
              : `${notice} isn't built yet.`}
          </p>
          <div className="flex justify-center gap-2 font-mono">
            {notice === "engine-room" ? (
              <button
                type="button"
                className="rounded-lg bg-observatory-cyan px-3 py-2 text-observatory-surface"
                onClick={() => {
                  setMode("engineer");
                  setNotice(null);
                }}
              >
                Switch mode
              </button>
            ) : null}
            <button
              type="button"
              className="rounded-lg border border-white/10 px-3 py-2 hover:bg-white/5"
              onClick={dismiss}
            >
              Close
            </button>
          </div>
        </div>
      ) : null}

      <nav
        aria-label="Applications"
        className="fixed bottom-[var(--dock-offset,0.5rem)] left-1/2 z-[1000] flex w-max max-w-[calc(100vw-0.5rem)] -translate-x-1/2 gap-0.5 overflow-x-auto sm:gap-1 rounded-2xl border border-white/10 bg-observatory-panel/90 p-1 shadow-2xl backdrop-blur"
      >
        {onOpenPalette ? (
          <button
            type="button"
            aria-haspopup="dialog"
            className={`${BUTTON} ${AVAILABLE}`}
            onClick={onOpenPalette}
          >
            <Icon name="grid" />
            Commands
          </button>
        ) : null}
        {ORDER.map(entry)}
        {pinned
          .filter((item) => !ORDER.includes(item.windowId))
          .map((item) => entry(item.windowId))}
        {!hasLaunchers && otherWindows.length === 0 ? (
          <span className="px-3 py-1 font-mono text-[11px] text-observatory-muted">
            no open windows
          </span>
        ) : (
          otherWindows.map((window) => (
            <button
              key={window.id}
              type="button"
              className={`${BUTTON} ${window.id === activeWindowId && !window.isMinimized ? ACTIVE : AVAILABLE}`}
              onClick={() => {
                if (window.isMinimized) restoreWindow(window.id);
                else focusWindow(window.id);
              }}
            >
              {window.title}
            </button>
          ))
        )}
      </nav>
    </>
  );
}
