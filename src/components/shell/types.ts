import type { ObservatoryMode } from "@/lib/observatory-mode";

export type WindowId = string;

export interface ShellWindow {
  id: WindowId;
  title: string;
  appId: string;
  /**
   * False while suspended: every reader that asks "is this window open?" then
   * ignores it without needing to know about suspension.
   */
  isOpen: boolean;
  isMinimized: boolean;
  zIndex: number;
  /**
   * Set when the current mode does not offer the window's app. The window
   * keeps its identity, position in the stack and minimized state, and comes
   * back when a mode that offers the app returns.
   */
  isSuspended?: boolean;
}

/**
 * info: panel only. warning: panel and badge. important: panel, badge and a
 * toast. Omitted means info.
 */
export type NotificationSeverity = "info" | "warning" | "important";

export interface ShellNotification {
  id: string;
  message: string;
  createdAt: number;
  severity?: NotificationSeverity;
  /**
   * Windows or apps this notice is about, by window id. The dock marks their
   * icons until the notice is read or the app is opened.
   */
  appIds?: string[];
  /** Set once the visitor has seen it in the panel. */
  read?: boolean;
  archived?: boolean;
}

/** The badge a command wears in the palette. */
export type CommandType = "NAV" | "ACT" | "LAY" | "DIS" | "SYS" | "ENT";

/**
 * How the Terminal reaches an action: the words a visitor types. The action's
 * own `execute` is what runs, so the Palette and the Terminal cannot drift.
 */
export interface TerminalBinding {
  /** The word typed first. Must not be the name of a built-in command. */
  name: string;
  /** Other spellings of the first word. */
  aliases?: readonly string[];
  /**
   * For an action that exists once per target, such as `live <project>`: the
   * lower-case words that pick this one. The first is listed on a bad guess.
   */
  arguments?: readonly string[];
  usage: string;
  /** The `help` line, and what is printed when the action runs. */
  description: string;
  /** Modes where it can be typed. Omitted: wherever the Terminal exists. */
  modes?: readonly ObservatoryMode[];
}

export interface CommandAction {
  id: string;
  label: string;
  description?: string;
  keywords?: string[];
  execute: () => void;
  /** Palette badge. Omitted: read from the ID (see `commandType`). */
  type?: CommandType;
  /**
   * Set while the command is listed but cannot run: "locked" for content the
   * visitor has not reached, "disabled" for a control that is switched off. An
   * unavailable command is shown as such and never executes.
   */
  unavailable?: "locked" | "disabled";
  /** `false` keeps it out of the Palette. Omitted: the Palette lists it. */
  palette?: false;
  /** Omitted: the Terminal does not offer it. */
  terminal?: TerminalBinding;
  /** Shift+Enter. Omit when the command has no separate window to open. */
  executeInNewWindow?: () => void;
  /** Ctrl+Enter. Omit when the command cannot open in the background. */
  executeInBackground?: () => void;
}
