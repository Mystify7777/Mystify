export type WindowId = string;

export interface ShellWindow {
  id: WindowId;
  title: string;
  appId: string;
  isOpen: boolean;
  isMinimized: boolean;
  zIndex: number;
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
  /** Set once the visitor has seen it in the panel. */
  read?: boolean;
  archived?: boolean;
}

export interface CommandAction {
  id: string;
  label: string;
  description?: string;
  keywords?: string[];
  execute: () => void;
}
