import type {
  NotificationSeverity,
  ShellNotification,
} from "@/components/shell/types";

const MINUTE = 60_000;
/** Full opacity for the first 10 minutes, faded until 60, then removed. */
export const FADE_AFTER_MS = 10 * MINUTE;
export const EXPIRE_AFTER_MS = 60 * MINUTE;
export const TOAST_MS = 5_000;
export const MAX_TOASTS = 3;

export const severityOf = (item: ShellNotification): NotificationSeverity =>
  item.severity ?? "info";

export const isExpired = (item: ShellNotification, now: number) =>
  now - item.createdAt >= EXPIRE_AFTER_MS;

export const isFaded = (item: ShellNotification, now: number) =>
  now - item.createdAt >= FADE_AFTER_MS;

/** What the panel lists: newest first, nothing past 60 minutes. */
export const listable = (items: readonly ShellNotification[], now: number) =>
  items
    .filter((item) => !isExpired(item, now))
    .sort((a, b) => b.createdAt - a.createdAt);

/** The badge counts unread warnings and important notices, never info. */
export const badgeCount = (items: readonly ShellNotification[], now: number) =>
  items.filter(
    (item) =>
      !item.read && !isExpired(item, now) && severityOf(item) !== "info",
  ).length;

export const wantsToast = (item: ShellNotification) =>
  severityOf(item) === "important";

export function timeAgo(createdAt: number, now: number) {
  const minutes = Math.floor((now - createdAt) / MINUTE);
  return minutes < 1 ? "just now" : `${minutes}m ago`;
}
