"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { appRegistry } from "@/components/shell/apps/app-registry";
import { MODE_WINDOW_LIMIT } from "@/components/shell/apps/contract";
import { effectiveMode, surfacesIn } from "@/components/shell/apps/registry";
import type { ShellWindow } from "@/components/shell/types";
import { useObservatoryStore } from "@/state/use-observatory-store";
import { useIsDesktop } from "@/components/shell/window-manager";

type NewWindow = Pick<ShellWindow, "id" | "title" | "appId">;

export interface WindowNotice {
  title: string;
  message: string;
}

/**
 * The per-mode window limit, for every window the shell opens, and what
 * happens to open windows when the mode (and so the limit) changes. Minimized
 * windows count toward the limit, as in planLaunch.
 */
export function useWindowBudget() {
  const desktop = useIsDesktop();
  const mode = useObservatoryStore((state) => state.mode);
  const windows = useObservatoryStore((state) => state.windows);
  const [notice, setNotice] = useState<WindowNotice | null>(null);
  const previousMode = useRef(mode);

  /** Opens or restores the window. False, with a notice, when it is refused. */
  const openWithinLimit = useCallback((next: NewWindow) => {
    const state = useObservatoryStore.getState();
    if (typeof window.matchMedia === "function" &&
      !window.matchMedia("(min-width: 1024px)").matches) {
      state.openWindow(next);
      return true;
    }
    const limit = MODE_WINDOW_LIMIT[effectiveMode(state.mode)];
    const open = state.windows.filter((item) => item.isOpen);
    if (!open.some((item) => item.id === next.id) && open.length >= limit) {
      setNotice({
        title: "Window limit reached",
        message:
          open.length > limit
            ? `You have ${open.length} windows open and this mode allows ${limit}. Close some to open ${next.title}.`
            : `You can open up to ${limit} windows. Close one to open ${next.title}.`,
      });
      return false;
    }
    state.openWindow(next);
    return true;
  }, []);

  // Never more windows on screen than the mode allows: after a mode switch, or
  // after restoring one of the extras, the least recently focused give way.
  // A layout effect, so a window the new mode does not offer is suspended
  // before the browser paints and never shows for a frame.
  useLayoutEffect(() => {
    const switched =
      previousMode.current !== null && previousMode.current !== mode;
    previousMode.current = mode;
    if (mode === null) return;
    const state = useObservatoryStore.getState();
    if (switched) {
      // An app this mode does not offer is suspended, not closed; one it does
      // offer comes back from suspension where it was left.
      state.windows.forEach((item) => {
        const app = appRegistry.get(item.id);
        if (!app) return;
        if (!surfacesIn(app, mode)) {
          if (item.isOpen) state.suspendWindow(item.id);
        } else if (item.isSuspended) {
          state.resumeWindow(item.id);
        }
      });
    }
    const extra = desktop || typeof window.matchMedia !== "function"
      ? useObservatoryStore
          .getState()
          .windows.filter((item) => item.isOpen && !item.isMinimized)
          .sort((a, b) => b.zIndex - a.zIndex)
          .slice(MODE_WINDOW_LIMIT[mode])
      : [];
    extra.forEach((item) => state.minimizeWindow(item.id));
    if (switched && extra.length > 0) {
      setNotice({
        title: "Windows minimized",
        message: `Some windows were minimized to fit this mode, which shows ${MODE_WINDOW_LIMIT[mode]} at a time. They are still in the dock.`,
      });
    } else if (extra.length > 0) {
      // Bringing one window back pushed another out. Never do that silently.
      const names = extra.map((item) => item.title).join(", ");
      const limit = MODE_WINDOW_LIMIT[mode];
      state.addNotification({
        id: `budget-${extra.map((item) => item.id).join("+")}-${Date.now()}`,
        createdAt: Date.now(),
        severity: "important",
        appIds: extra.map((item) => item.id),
        message: `${names} minimized to make room: ${mode[0].toUpperCase()}${mode.slice(1)} mode shows ${limit} windows at a time. ${extra.length === 1 ? "It is" : "They are"} still in the dock.`,
      });
    }
  }, [mode, windows, desktop]);

  const dismissNotice = useCallback(() => setNotice(null), []);

  return { openWithinLimit, notice, dismissNotice };
}
