// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Notifications } from "@/components/shell/notifications";
import { StatusBar } from "@/components/shell/status-bar";
import type { NotificationSeverity } from "@/components/shell/types";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

const store = () => useObservatoryStore.getState();
const setMode = (mode: ObservatoryMode) =>
  act(() => useObservatoryStore.setState({ mode }));
const add = (id: string, severity?: NotificationSeverity, ageMinutes = 0) =>
  act(() =>
    store().addNotification({
      id,
      message: `Message ${id}`,
      createdAt: Date.now() - ageMinutes * 60_000,
      severity,
    }),
  );
const bell = () => screen.getByRole("button", { name: /^Notifications:/ });
const panel = () => screen.getByRole("region", { name: "Notifications panel" });

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  act(() => useObservatoryStore.setState({ mode: null, notifications: [] }));
});

describe("notification panel", () => {
  it("lists notices newest first with their age, and dismisses one", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    setMode("explorer");
    add("old", "info", 12);
    add("new", "info", 0);
    render(<StatusBar />);

    await user.click(bell());
    const rows = within(panel()).getAllByRole("listitem");
    expect(rows[0].textContent).toMatch(/Message new.*just now/);
    expect(rows[1].textContent).toMatch(/Message old.*12m ago/);

    await user.click(
      within(panel()).getByRole("button", { name: "Dismiss: Message new" }),
    );
    expect(within(panel()).getAllByRole("listitem")).toHaveLength(1);
    expect(store().notifications.map((item) => item.id)).toEqual(["old"]);
    expect(document.activeElement).toBe(panel());
  });

  it("offers dismissal in Explorer and Engineer but never in Recruiter", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    for (const mode of ["explorer", "engineer", "recruiter"] as const) {
      act(() => useObservatoryStore.setState({ notifications: [] }));
      setMode(mode);
      add("a");
      const { unmount } = render(<StatusBar />);
      await user.click(bell());
      expect(
        within(panel()).queryAllByRole("button", { name: /^Dismiss/ }),
      ).toHaveLength(mode === "recruiter" ? 0 : 1);
      unmount();
    }
  });

  it("badges warnings and important notices but not info", () => {
    setMode("explorer");
    add("a", "info");
    render(<StatusBar />);
    expect(bell().getAttribute("aria-label")).toBe("Notifications: no new");

    add("b", "warning");
    add("c", "important");
    expect(bell().getAttribute("aria-label")).toBe("Notifications: 2 new");
  });

  it("fades a notice after 10 minutes and removes it after 60", () => {
    setMode("recruiter");
    add("a", "info", 9);
    render(<StatusBar />);
    act(() => void vi.advanceTimersByTime(60_000 + 30_000));
    act(() => bell().click());
    expect(
      within(panel()).getByRole("listitem").getAttribute("data-faded"),
    ).toBe("true");

    act(() => void vi.advanceTimersByTime(55 * 60_000));
    expect(store().notifications).toHaveLength(0);
    expect(within(panel()).getByText("You're all clear.")).toBeTruthy();
  });

  it("marks read on open in Recruiter, by hand in Engineer", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    setMode("engineer");
    add("a", "warning");
    const { unmount } = render(<StatusBar />);
    await user.click(bell());
    expect(bell().getAttribute("aria-label")).toBe("Notifications: 1 new");
    expect(
      within(panel()).getByRole("listitem").getAttribute("data-unread"),
    ).toBe("true");
    await user.click(
      within(panel()).getByRole("button", { name: "Mark all read" }),
    );
    expect(bell().getAttribute("aria-label")).toBe("Notifications: no new");
    unmount();

    act(() => useObservatoryStore.setState({ notifications: [] }));
    setMode("recruiter");
    add("b", "warning");
    render(<StatusBar />);
    await user.click(bell());
    expect(bell().getAttribute("aria-label")).toBe("Notifications: no new");
  });

  it("clears everything in Explorer and offers no actions in Recruiter", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    setMode("explorer");
    add("a");
    add("b");
    const { unmount } = render(<StatusBar />);
    await user.click(bell());
    await user.click(
      within(panel()).getByRole("button", { name: "Clear all" }),
    );
    expect(store().notifications).toHaveLength(0);
    expect(within(panel()).getByText("The observatory is quiet.")).toBeTruthy();
    unmount();

    setMode("recruiter");
    add("c");
    render(<StatusBar />);
    await user.click(bell());
    expect(
      within(panel()).queryByRole("button", { name: "Clear all" }),
    ).toBeNull();
    expect(
      within(panel()).queryByRole("button", { name: "Mark all read" }),
    ).toBeNull();
  });
});

describe("notification toasts", () => {
  const toasts = () => screen.queryAllByRole("status");

  it("toasts important notices only, then fades them after five seconds", () => {
    render(<Notifications />);
    add("info", "info");
    add("warn", "warning");
    expect(toasts()).toHaveLength(0);

    add("big", "important");
    expect(toasts()).toHaveLength(1);
    act(() => void vi.advanceTimersByTime(5_000 + 300));
    expect(toasts()).toHaveLength(0);
    // The notice itself is still there for the panel.
    expect(store().notifications).toHaveLength(3);
  });

  it("shows at most three and drops the oldest first", () => {
    render(<Notifications />);
    ["a", "b", "c", "d"].forEach((id) => add(id, "important"));
    expect(toasts().map((node) => node.textContent)).toEqual([
      "Message b×",
      "Message c×",
      "Message d×",
    ]);
  });

  it("does not toast what was already there, and a closed toast stays listed", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    add("before", "important");
    render(<Notifications />);
    expect(toasts()).toHaveLength(0);

    add("now", "important");
    await user.click(
      screen.getByRole("button", { name: "Dismiss notification" }),
    );
    expect(toasts()).toHaveLength(0);
    expect(store().notifications.map((item) => item.id)).toContain("now");
  });

  it("holds a toast while it is hovered", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Notifications />);
    add("a", "important");
    await user.hover(toasts()[0]);
    act(() => void vi.advanceTimersByTime(20_000));
    expect(toasts()).toHaveLength(1);
    await user.unhover(toasts()[0]);
    act(() => void vi.advanceTimersByTime(5_300));
    expect(toasts()).toHaveLength(0);
  });
});
