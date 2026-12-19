import { create } from "zustand";
import type {
  CommandAction,
  ShellNotification,
  ShellWindow,
  WindowId,
} from "@/components/shell/types";
import { isExpired } from "@/components/shell/notification-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export type { ObservatoryMode };

export const MODE_STORAGE_KEY = "observatory.mode";
const VALID_MODES: readonly ObservatoryMode[] = [
  "recruiter",
  "explorer",
  "engineer",
];

// The preference is a convenience: storage can be unavailable (privacy
// settings, quota, sandboxed frames), and even reading `window.localStorage`
// can throw, so failures never block choosing or clearing a mode.
function readStoredMode(): ObservatoryMode | null {
  if (typeof window === "undefined") return null;

  try {
    const storedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
    return VALID_MODES.includes(storedMode as ObservatoryMode)
      ? (storedMode as ObservatoryMode)
      : null;
  } catch {
    return null;
  }
}

function writeStoredMode(mode: ObservatoryMode | null) {
  if (typeof window === "undefined") return;

  try {
    if (mode === null) {
      window.localStorage.removeItem(MODE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    }
  } catch {
    // The in-memory mode still applies for this page load.
  }
}

// When the active window leaves the screen, the next one down takes focus.
function topmostShowing(windows: readonly ShellWindow[]): WindowId | null {
  const showing = windows.filter((item) => item.isOpen && !item.isMinimized);
  return showing.sort((a, b) => b.zIndex - a.zIndex)[0]?.id ?? null;
}

interface ObservatoryState {
  mode: ObservatoryMode | null;
  windows: ShellWindow[];
  notifications: ShellNotification[];
  commands: CommandAction[];
  activeWindowId: WindowId | null;
  nextZIndex: number;
  setMode: (mode: ObservatoryMode) => void;
  hydrateMode: () => void;
  clearMode: () => void;
  /**
   * Back to how a new visitor finds the shell: no mode, no windows, no
   * notifications. Registered commands are configuration and stay.
   */
  resetVisitorState: () => void;
  registerCommand: (command: CommandAction) => void;
  unregisterCommand: (commandId: string) => void;
  openWindow: (
    window: Omit<ShellWindow, "isOpen" | "isMinimized" | "zIndex">,
  ) => void;
  focusWindow: (windowId: WindowId) => void;
  minimizeWindow: (windowId: WindowId) => void;
  restoreWindow: (windowId: WindowId) => void;
  closeWindow: (windowId: WindowId) => void;
  /** Renames an open window, for an app a mode names differently. */
  setWindowTitle: (windowId: WindowId, title: string) => void;
  /** Takes an open window out of play without forgetting it. */
  suspendWindow: (windowId: WindowId) => void;
  /** Puts a suspended window back as it was. It does not take focus. */
  resumeWindow: (windowId: WindowId) => void;
  addNotification: (notification: ShellNotification) => void;
  clearNotification: (notificationId: string) => void;
  clearAllNotifications: () => void;
  markAllNotificationsRead: () => void;
  /** The visitor opened this app: its dock notices have been seen. */
  markAppNotificationsRead: (appId: string) => void;
  /** Removes notifications past their 60 minutes. */
  pruneNotifications: (now: number) => void;
}

export const useObservatoryStore = create<ObservatoryState>((set) => ({
  // Always null at creation so the server render matches the first client
  // render; the stored preference is applied by hydrateMode() after mount.
  mode: null,
  windows: [],
  notifications: [],
  commands: [],
  activeWindowId: null,
  nextZIndex: 1,
  setMode: (mode) => {
    writeStoredMode(mode);
    set({ mode });
  },
  hydrateMode: () => {
    const storedMode = readStoredMode();
    if (storedMode !== null) set({ mode: storedMode });
  },
  clearMode: () => {
    writeStoredMode(null);
    set({ mode: null });
  },
  resetVisitorState: () => {
    writeStoredMode(null);
    set({
      mode: null,
      windows: [],
      notifications: [],
      activeWindowId: null,
      nextZIndex: 1,
    });
  },
  registerCommand: (command) =>
    set((state) => ({
      commands: [
        ...state.commands.filter((item) => item.id !== command.id),
        command,
      ],
    })),
  unregisterCommand: (commandId) =>
    set((state) => ({
      commands: state.commands.filter((command) => command.id !== commandId),
    })),
  openWindow: (window) =>
    set((state) => {
      const existing = state.windows.find((item) => item.id === window.id);
      const zIndex = state.nextZIndex;
      if (existing) {
        return {
          windows: state.windows.map((item) =>
            item.id === window.id
              ? {
                  ...item,
                  isOpen: true,
                  isSuspended: false,
                  isMinimized: false,
                  zIndex,
                }
              : item,
          ),
          activeWindowId: window.id,
          nextZIndex: zIndex + 1,
        };
      }

      return {
        windows: [
          ...state.windows,
          { ...window, isOpen: true, isMinimized: false, zIndex },
        ],
        activeWindowId: window.id,
        nextZIndex: zIndex + 1,
      };
    }),
  focusWindow: (windowId) =>
    set((state) => {
      const target = state.windows.find(
        (window) => window.id === windowId && window.isOpen,
      );
      if (!target || state.activeWindowId === windowId) return state;

      return {
        windows: state.windows.map((window) =>
          window.id === windowId
            ? { ...window, isMinimized: false, zIndex: state.nextZIndex }
            : window,
        ),
        activeWindowId: windowId,
        nextZIndex: state.nextZIndex + 1,
      };
    }),
  minimizeWindow: (windowId) =>
    set((state) => {
      const windows = state.windows.map((window) =>
        window.id === windowId ? { ...window, isMinimized: true } : window,
      );
      return {
        windows,
        activeWindowId:
          state.activeWindowId === windowId
            ? topmostShowing(windows)
            : state.activeWindowId,
      };
    }),
  restoreWindow: (windowId) =>
    set((state) => {
      const target = state.windows.find(
        (window) => window.id === windowId && window.isOpen,
      );
      if (!target) return state;

      return {
        windows: state.windows.map((window) =>
          window.id === windowId
            ? { ...window, isMinimized: false, zIndex: state.nextZIndex }
            : window,
        ),
        activeWindowId: windowId,
        nextZIndex: state.nextZIndex + 1,
      };
    }),
  suspendWindow: (windowId) =>
    set((state) => {
      if (!state.windows.some((item) => item.id === windowId && item.isOpen)) {
        return state;
      }
      const windows = state.windows.map((item) =>
        item.id === windowId
          ? { ...item, isOpen: false, isSuspended: true }
          : item,
      );
      return {
        windows,
        activeWindowId:
          state.activeWindowId === windowId
            ? topmostShowing(windows)
            : state.activeWindowId,
      };
    }),
  resumeWindow: (windowId) =>
    set((state) => {
      if (
        !state.windows.some((item) => item.id === windowId && item.isSuspended)
      ) {
        return state;
      }
      return {
        windows: state.windows.map((item) =>
          item.id === windowId
            ? { ...item, isOpen: true, isSuspended: false }
            : item,
        ),
      };
    }),
  setWindowTitle: (windowId, title) =>
    set((state) =>
      state.windows.some(
        (window) => window.id === windowId && window.title !== title,
      )
        ? {
            windows: state.windows.map((window) =>
              window.id === windowId ? { ...window, title } : window,
            ),
          }
        : state,
    ),
  closeWindow: (windowId) =>
    set((state) => {
      const targetExists = state.windows.some(
        (window) => window.id === windowId,
      );
      if (!targetExists) return state;

      const windows = state.windows.filter((window) => window.id !== windowId);
      return {
        windows,
        activeWindowId:
          state.activeWindowId === windowId
            ? topmostShowing(windows)
            : state.activeWindowId,
      };
    }),
  addNotification: (notification) =>
    set((state) => ({ notifications: [notification, ...state.notifications] })),
  clearNotification: (notificationId) =>
    set((state) => ({
      notifications: state.notifications.filter(
        (notification) => notification.id !== notificationId,
      ),
    })),
  clearAllNotifications: () => set({ notifications: [] }),
  markAllNotificationsRead: () =>
    set((state) =>
      state.notifications.some((item) => !item.read)
        ? {
            notifications: state.notifications.map((item) => ({
              ...item,
              read: true,
            })),
          }
        : state,
    ),
  markAppNotificationsRead: (appId) =>
    set((state) =>
      state.notifications.some(
        (item) => !item.read && item.appIds?.includes(appId),
      )
        ? {
            notifications: state.notifications.map((item) =>
              !item.read && item.appIds?.includes(appId)
                ? { ...item, read: true }
                : item,
            ),
          }
        : state,
    ),
  pruneNotifications: (now) =>
    set((state) => {
      const kept = state.notifications.filter((item) => !isExpired(item, now));
      return kept.length === state.notifications.length
        ? state
        : { notifications: kept };
    }),
}));
