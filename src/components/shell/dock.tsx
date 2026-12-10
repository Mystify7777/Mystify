"use client";

import React from "react";
import { useObservatoryStore } from "@/state/use-observatory-store";
import type { WindowId } from "@/components/shell/types";

interface DockProps {
  /** Pinned Projects entry. It stands in for that window's own dock button. */
  projects?: { windowId: WindowId; onOpen: () => void };
  /** Pinned registry apps. Each stands in for that window's own dock button. */
  apps?: readonly { windowId: WindowId; title: string; onOpen: () => void }[];
  onOpenPalette?: () => void;
}

const BUTTON =
  "shrink-0 whitespace-nowrap rounded-xl px-3 py-2 font-mono text-[11px] transition duration-observatory focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-amber [@media(pointer:coarse)]:min-h-11";
const ACTIVE = "bg-white/5 text-observatory-ink";
const IDLE =
  "text-observatory-muted hover:bg-white/5 hover:text-observatory-ink";

export function Dock({ projects, apps = [], onOpenPalette }: DockProps) {
  const windows = useObservatoryStore((state) => state.windows);
  const activeWindowId = useObservatoryStore((state) => state.activeWindowId);
  const restoreWindow = useObservatoryStore((state) => state.restoreWindow);
  const focusWindow = useObservatoryStore((state) => state.focusWindow);

  const pinnedIds = new Set<WindowId>([
    ...(projects ? [projects.windowId] : []),
    ...apps.map((app) => app.windowId),
  ]);
  const openWindows = windows.filter(
    (window) => window.isOpen && !pinnedIds.has(window.id),
  );
  const hasLaunchers = Boolean(projects || apps.length > 0 || onOpenPalette);

  return (
    <nav
      aria-label="Applications"
      className="fixed bottom-4 left-1/2 z-[1000] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-observatory-panel/90 p-2 shadow-2xl backdrop-blur"
    >
      {projects ? (
        <button
          type="button"
          className={`${BUTTON} ${activeWindowId === projects.windowId ? ACTIVE : "text-observatory-ink hover:bg-white/5"}`}
          onClick={projects.onOpen}
        >
          Projects
        </button>
      ) : null}
      {apps.map((app) => (
        <button
          key={app.windowId}
          type="button"
          className={`${BUTTON} ${activeWindowId === app.windowId ? ACTIVE : "text-observatory-ink hover:bg-white/5"}`}
          onClick={app.onOpen}
        >
          {app.title}
        </button>
      ))}
      {onOpenPalette ? (
        <button
          type="button"
          aria-haspopup="dialog"
          className={`${BUTTON} ${IDLE}`}
          onClick={onOpenPalette}
        >
          Commands
        </button>
      ) : null}
      {!hasLaunchers && openWindows.length === 0 ? (
        <span className="px-3 py-1 font-mono text-[11px] text-observatory-muted">
          no open windows
        </span>
      ) : (
        openWindows.map((window) => {
          const isActive = window.id === activeWindowId;
          return (
            <button
              key={window.id}
              type="button"
              className={`${BUTTON} ${window.isMinimized || !isActive ? IDLE : ACTIVE}`}
              onClick={() => {
                if (window.isMinimized) restoreWindow(window.id);
                else focusWindow(window.id);
              }}
            >
              {window.title}
            </button>
          );
        })
      )}
    </nav>
  );
}
