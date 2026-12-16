"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { MODE_GATEWAY_CONTENT } from "@/components/modes/mode-gateway";
import { CHAOS_COMPONENTS, useChaos } from "@/components/shell/chaos";
import { useObservatoryStore } from "@/state/use-observatory-store";

const MAX_ENTRIES = 200;

export interface SessionLogEntry {
  /** Local time, HH:MM:SS. */
  at: string;
  text: string;
}

interface SessionLogState {
  entries: readonly SessionLogEntry[];
  record: (text: string) => void;
  /** Forgets this session's entries (used by Reset Observatory). */
  clear: () => void;
}

/**
 * What the shell has actually done this session, newest last. Held in memory
 * only; the status strip shows the latest line and the Terminal prints more.
 */
export const useSessionLog = create<SessionLogState>((set) => ({
  entries: [],
  record: (text) =>
    set((state) => ({
      entries: [
        ...state.entries.slice(-(MAX_ENTRIES - 1)),
        { at: new Date().toTimeString().slice(0, 8), text },
      ],
    })),
  clear: () => set({ entries: [] }),
}));

type StoreState = ReturnType<typeof useObservatoryStore.getState>;

/** The one line describing what changed between two store states, if any. */
function describeChange(state: StoreState, previous: StoreState) {
  if (state.mode !== previous.mode && state.mode) {
    return `Perspective switched to ${MODE_GATEWAY_CONTENT[state.mode].title}.`;
  }
  if (state.notifications.length > previous.notifications.length) {
    return state.notifications[0]?.message;
  }
  for (const item of state.windows) {
    const before = previous.windows.find((other) => other.id === item.id);
    if (before?.isOpen && item.isSuspended) return `${item.title} suspended.`;
    if (before?.isSuspended && item.isOpen) return `${item.title} resumed.`;
    if (!before?.isOpen && item.isOpen) return `${item.title} opened.`;
    if (before && !before.isMinimized && item.isMinimized) {
      return `${item.title} minimized.`;
    }
    if (before?.isMinimized && !item.isMinimized) {
      return `${item.title} restored.`;
    }
  }
  const closed = previous.windows.find(
    (item) => !state.windows.some((other) => other.id === item.id),
  );
  if (closed) return `${closed.title} closed.`;
  if (state.activeWindowId !== previous.activeWindowId) {
    const focused = state.windows.find(
      (item) => item.id === state.activeWindowId,
    );
    if (focused) return `${focused.title} focused.`;
  }
  return undefined;
}

/** Mount once. Turns real shell and connection events into log entries. */
export function useSessionLogRecorder() {
  useEffect(() => {
    const record = useSessionLog.getState().record;
    const online = () => record("Connection restored.");
    const offline = () => record("Connection lost.");
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    const unsubscribe = useObservatoryStore.subscribe((state, previous) => {
      const text = describeChange(state, previous);
      if (text) record(text);
    });
    const unsubscribeChaos = useChaos.subscribe((state, previous) => {
      for (const item of CHAOS_COMPONENTS) {
        const now = state.off.includes(item.id);
        if (now !== previous.off.includes(item.id)) {
          record(`${item.label} switched ${now ? "off" : "on"}.`);
        }
      }
    });
    return () => {
      unsubscribeChaos();
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      unsubscribe();
    };
  }, []);
}
