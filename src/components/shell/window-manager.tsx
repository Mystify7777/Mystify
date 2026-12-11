"use client";

import type { PropsWithChildren } from "react";
import { useObservatoryStore } from "@/state/use-observatory-store";
import type { WindowId } from "@/components/shell/types";

interface WindowManagerProps extends PropsWithChildren {
  windowId: WindowId;
}

export function WindowManager({ children, windowId }: WindowManagerProps) {
  const window = useObservatoryStore((state) =>
    state.windows.find((item) => item.id === windowId),
  );
  const focusWindow = useObservatoryStore((state) => state.focusWindow);
  const minimizeWindow = useObservatoryStore((state) => state.minimizeWindow);
  const closeWindow = useObservatoryStore((state) => state.closeWindow);

  if (!window?.isOpen || window.isMinimized) return null;

  // Fixed to the viewport, between the status bar and the dock, so the title
  // bar and its controls stay on screen however far the page has scrolled. A
  // window taller than that space scrolls its own body.
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[var(--shell-bottom,5rem)] top-12 flex items-center justify-center"
      style={{ zIndex: window.zIndex }}
    >
      <section
        aria-label={window.title}
        data-window={window.id}
        tabIndex={-1}
        className="pointer-events-auto flex max-h-full w-[min(90vw,720px)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-observatory-panel shadow-2xl"
        onMouseDown={() => focusWindow(window.id)}
      >
        <div className="flex h-9 shrink-0 items-center justify-between border-b border-white/10 px-3 font-mono text-[11px] text-observatory-muted">
          <span>{window.title}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="rounded px-2 py-1 hover:bg-white/5 hover:text-observatory-ink"
              aria-label={`Minimize ${window.title}`}
              onClick={() => minimizeWindow(window.id)}
            >
              —
            </button>
            <button
              type="button"
              className="rounded px-2 py-1 hover:bg-white/5 hover:text-observatory-ink"
              aria-label={`Close ${window.title}`}
              onClick={() => closeWindow(window.id)}
            >
              ×
            </button>
          </div>
        </div>
        <div className="flex min-h-0 flex-col overflow-y-auto p-4">
          {children}
        </div>
      </section>
    </div>
  );
}
