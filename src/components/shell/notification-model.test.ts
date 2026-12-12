import { describe, expect, it } from "vitest";
import {
  badgeCount,
  EXPIRE_AFTER_MS,
  FADE_AFTER_MS,
  isExpired,
  isFaded,
  listable,
  timeAgo,
  wantsToast,
} from "@/components/shell/notification-model";
import type { ShellNotification } from "@/components/shell/types";

const NOW = 10_000_000;
const note = (
  id: string,
  age: number,
  extra: Partial<ShellNotification> = {},
): ShellNotification => ({ id, message: id, createdAt: NOW - age, ...extra });

describe("notification model", () => {
  it("fades after 10 minutes and expires at 60", () => {
    expect(isFaded(note("a", FADE_AFTER_MS - 1), NOW)).toBe(false);
    expect(isFaded(note("a", FADE_AFTER_MS), NOW)).toBe(true);
    expect(isExpired(note("a", EXPIRE_AFTER_MS - 1), NOW)).toBe(false);
    expect(isExpired(note("a", EXPIRE_AFTER_MS), NOW)).toBe(true);
  });

  it("lists newest first and drops expired notices", () => {
    const items = [
      note("old", 5 * 60_000),
      note("gone", EXPIRE_AFTER_MS),
      note("new", 1_000),
    ];
    expect(listable(items, NOW).map((item) => item.id)).toEqual(["new", "old"]);
  });

  it("badges only unread warnings and important notices", () => {
    const items = [
      note("info", 0),
      note("warn", 0, { severity: "warning" }),
      note("read", 0, { severity: "important", read: true }),
      note("imp", 0, { severity: "important" }),
      note("expired", EXPIRE_AFTER_MS, { severity: "warning" }),
    ];
    expect(badgeCount(items, NOW)).toBe(2);
  });

  it("toasts important notices only", () => {
    expect(wantsToast(note("a", 0))).toBe(false);
    expect(wantsToast(note("a", 0, { severity: "warning" }))).toBe(false);
    expect(wantsToast(note("a", 0, { severity: "important" }))).toBe(true);
  });

  it("words ages in minutes", () => {
    expect(timeAgo(NOW - 30_000, NOW)).toBe("just now");
    expect(timeAgo(NOW - 12 * 60_000, NOW)).toBe("12m ago");
  });
});
