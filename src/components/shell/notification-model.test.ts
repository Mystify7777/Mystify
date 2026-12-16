import { describe, expect, it } from "vitest";
import {
  badgeCount,
  describeDockNotice,
  dockNotice,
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

describe("dockNotice", () => {
  it("is null when nothing names the app", () => {
    const items = [note("a", 0), note("b", 0, { appIds: ["lab"] })];

    expect(dockNotice(items, "projects", NOW)).toBeNull();
  });

  it("reports the most severe unread notice and how many there are", () => {
    const items = [
      note("a", 0, { appIds: ["projects"], severity: "info" }),
      note("b", 0, { appIds: ["projects", "lab"], severity: "important" }),
      note("c", 0, { appIds: ["projects"], severity: "warning" }),
    ];

    expect(dockNotice(items, "projects", NOW)).toEqual({
      severity: "important",
      count: 3,
      important: 1,
    });
    expect(dockNotice(items, "lab", NOW)).toEqual({
      severity: "important",
      count: 1,
      important: 1,
    });
  });

  it("treats a notice with no severity as info", () => {
    const items = [note("a", 0, { appIds: ["projects"] })];

    expect(dockNotice(items, "projects", NOW)?.severity).toBe("info");
  });

  it("ignores read and expired notices", () => {
    const items = [
      note("a", 0, { appIds: ["projects"], read: true }),
      note("b", EXPIRE_AFTER_MS, { appIds: ["projects"] }),
    ];

    expect(dockNotice(items, "projects", NOW)).toBeNull();
  });
});

describe("describeDockNotice", () => {
  it("only says important when every notice is", () => {
    expect(describeDockNotice({ count: 1, important: 1 })).toBe(
      "1 unread important notice",
    );
    expect(describeDockNotice({ count: 3, important: 3 })).toBe(
      "3 unread important notices",
    );
  });

  it("counts the important ones separately in a mix", () => {
    expect(describeDockNotice({ count: 3, important: 1 })).toBe(
      "3 unread notices, 1 important",
    );
  });

  it("says nothing about severity when none is important", () => {
    expect(describeDockNotice({ count: 1, important: 0 })).toBe(
      "1 unread notice",
    );
    expect(describeDockNotice({ count: 2, important: 0 })).toBe(
      "2 unread notices",
    );
  });
});
