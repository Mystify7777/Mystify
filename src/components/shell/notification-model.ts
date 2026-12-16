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

const RANK: Record<NotificationSeverity, number> = {
  info: 0,
  warning: 1,
  important: 2,
};

/**
 * What the dock shows on an app's icon: the most severe unread, unexpired
 * notice that names the app, and how many there are. Null when there is none.
 */
export function dockNotice(
  items: readonly ShellNotification[],
  appId: string,
  now: number,
): { severity: NotificationSeverity; count: number; important: number } | null {
  let severity: NotificationSeverity | null = null;
  let count = 0;
  let important = 0;
  for (const item of items) {
    if (item.read || isExpired(item, now) || !item.appIds?.includes(appId))
      continue;
    count += 1;
    const level = severityOf(item);
    if (level === "important") important += 1;
    if (severity === null || RANK[level] > RANK[severity]) severity = level;
  }
  return severity === null ? null : { severity, count, important };
}

/** Hover text for a dock notice. It only calls a notice important if it is. */
export function describeDockNotice(notice: {
  count: number;
  important: number;
}): string {
  const noun = notice.count === 1 ? "notice" : "notices";
  if (notice.important === notice.count)
    return `${notice.count} unread important ${noun}`;
  if (notice.important > 0)
    return `${notice.count} unread ${noun}, ${notice.important} important`;
  return `${notice.count} unread ${noun}`;
}

export const wantsToast = (item: ShellNotification) =>
  severityOf(item) === "important";

export function timeAgo(createdAt: number, now: number) {
  const minutes = Math.floor((now - createdAt) / MINUTE);
  return minutes < 1 ? "just now" : `${minutes}m ago`;
}
