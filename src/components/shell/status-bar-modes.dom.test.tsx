// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSessionLog } from "@/components/shell/session-log";
import { StatusBar } from "@/components/shell/status-bar";
import { AMBIENT_LOG_MS, StatusStrip } from "@/components/shell/status-strip";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

const WINDOW = { id: "contact", title: "Contact", appId: "contact" };

const setMode = (mode: ObservatoryMode) =>
  act(() => useObservatoryStore.setState({ mode }));
const store = () => useObservatoryStore.getState();

afterEach(() => {
  cleanup();
  useSessionLog.setState({ entries: [] });
  vi.useRealTimers();
  window.localStorage.clear();
  delete document.documentElement.dataset.motion;
  act(() =>
    useObservatoryStore.setState({
      mode: null,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    }),
  );
});

const has = (name: RegExp | string) =>
  screen.queryByRole("button", { name }) !== null;

describe("StatusBar mode variants", () => {
  it.each([
    ["recruiter", false, false],
    ["explorer", true, false],
    ["engineer", true, true],
  ] as const)("shows the %s control set", (mode, motion, diagnostics) => {
    setMode(mode);
    render(<StatusBar />);

    expect(has("Reduce motion")).toBe(motion);
    expect(has(/Diagnostics overlay/)).toBe(diagnostics);
    expect(has(/^Connection:/)).toBe(diagnostics);
    expect(screen.queryByTestId("observatory-pulse") !== null).toBe(
      mode === "explorer",
    );
    expect(screen.queryByText("Weather unavailable") !== null).toBe(
      mode !== "engineer",
    );
  });

  it("applies and remembers reduced motion", async () => {
    setMode("explorer");
    render(<StatusBar />);

    await userEvent.click(
      screen.getByRole("button", { name: "Reduce motion" }),
    );

    expect(document.documentElement.dataset.motion).toBe("reduced");
    expect(window.localStorage.getItem("observatory.motion")).toBe("reduced");
  });

  it("shows connection details without inventing readings", async () => {
    const user = userEvent.setup();
    setMode("engineer");
    render(<StatusBar />);

    await user.click(screen.getByRole("button", { name: /^Connection:/ }));
    expect(screen.getByText("Uplink").nextSibling?.textContent).toBe(
      "Unavailable",
    );

    await user.keyboard("{Escape}");
    expect(screen.queryByText("Uplink")).toBeNull();
  });

  it("counts unseen notices and clears the marker once opened", async () => {
    setMode("explorer");
    act(() =>
      store().addNotification({
        id: "a",
        message: "Hello",
        createdAt: Date.now(),
        severity: "warning",
      }),
    );
    render(<StatusBar />);

    await userEvent.click(
      screen.getByRole("button", { name: "Notifications: 1 new" }),
    );

    // Opening marks it read in Explorer; the notice itself stays listed.
    expect(has("Notifications: no new")).toBe(true);
    expect(store().notifications).toHaveLength(1);
    expect(store().notifications[0].read).toBe(true);
  });

  it("closes the notification note and the connection panel with Escape", async () => {
    const user = userEvent.setup();
    setMode("engineer");
    act(() =>
      store().addNotification({
        id: "a",
        message: "Hello",
        createdAt: Date.now(),
      }),
    );
    render(<StatusBar />);

    const bell = screen.getByRole("button", { name: /^Notifications/ });
    await user.click(bell);
    expect(
      screen.getByRole("region", { name: "Notifications panel" }),
    ).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("region", { name: "Notifications panel" }),
    ).toBeNull();
    expect(document.activeElement).toBe(bell);
  });

  it("describes Engineer without claiming anything about the system", () => {
    setMode("engineer");
    render(<StatusBar />);
    expect(screen.getByText("Select a tool to inspect.")).toBeTruthy();

    act(() =>
      store().openWindow({
        id: "engine-room",
        title: "Engine Room",
        appId: "engine-room",
      }),
    );
    expect(screen.getByText("Engine Room / Inspection")).toBeTruthy();
  });

  it("reads the open window in each mode's register", () => {
    setMode("recruiter");
    render(<StatusBar />);
    act(() => store().openWindow(WINDOW));
    expect(screen.getByText("Ready to connect.")).toBeTruthy();

    setMode("explorer");
    act(() => store().closeWindow(WINDOW.id));
    act(() => store().openWindow(WINDOW));
    expect(screen.getByText("You've been here before.")).toBeTruthy();
  });
});

describe("StatusStrip mode variants", () => {
  it("rotates the Recruiter line slowly", () => {
    vi.useFakeTimers();
    render(<StatusStrip mode="recruiter" startedAt={Date.now()} />);
    expect(screen.getByText(/Awaiting input/)).toBeTruthy();

    act(() => vi.advanceTimersByTime(AMBIENT_LOG_MS));

    expect(screen.getByText(/Session time: 00:00:12/)).toBeTruthy();
  });

  it("logs activity for Explorer and keeps the hint unavailable without an Assistant", () => {
    render(<StatusStrip mode="explorer" startedAt={null} />);
    act(() => store().openWindow(WINDOW));
    expect(screen.getByText(/Contact opened\./)).toBeTruthy();

    act(() => store().minimizeWindow(WINDOW.id));
    expect(screen.getByText(/Contact minimized\./)).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: /^Hint/ })
        .getAttribute("aria-disabled"),
    ).toBe("true");
  });

  it("makes the Explorer hint open the Assistant where one is offered", async () => {
    const onOpenAssistant = vi.fn();
    render(
      <StatusStrip
        mode="explorer"
        startedAt={null}
        onOpenAssistant={onOpenAssistant}
      />,
    );
    const hint = screen.getByRole("button", { name: /^Hint/ });
    expect(hint.getAttribute("aria-disabled")).toBeNull();

    await userEvent.click(hint);

    expect(onOpenAssistant).toHaveBeenCalledOnce();
  });

  it("offers no hint button at all outside Explorer", () => {
    render(
      <StatusStrip
        mode="recruiter"
        startedAt={null}
        onOpenAssistant={() => {}}
      />,
    );
    expect(screen.queryByRole("button", { name: /^Hint/ })).toBeNull();
  });

  it("keeps the Engineer strip visible and reserves its space", () => {
    const { unmount } = render(
      <StatusStrip mode="engineer" startedAt={null} />,
    );
    const strip = screen.getByRole("contentinfo");

    expect(strip.className).not.toMatch(/\bhidden\b/);
    expect(document.documentElement.dataset.strip).toBe("always");

    unmount();
    expect(document.documentElement.dataset.strip).toBeUndefined();
  });

  describe("passive log panel", () => {
    const openLog = async (onOpenTerminal?: () => void) => {
      const user = userEvent.setup();
      render(
        <StatusStrip
          mode="engineer"
          startedAt={null}
          onOpenTerminal={onOpenTerminal}
        />,
      );
      const button = screen.getByRole("button", { name: /^System log/ });
      await user.click(button);
      return { user, button };
    };
    const panel = () => screen.queryByRole("dialog", { name: /System log/ });
    const handle = () => screen.getByRole("separator");

    it("opens read-only with the session's events and no input", async () => {
      const { button } = await openLog();
      expect(screen.getByRole("log").textContent).toBe(
        "No events recorded yet.",
      );
      act(() => store().openWindow(WINDOW));

      expect(button.getAttribute("aria-expanded")).toBe("true");
      expect(panel()).not.toBeNull();
      expect(screen.getByRole("log").textContent).toMatch(
        /\[\d\d:\d\d:\d\d\] Contact opened\./,
      );
      expect(screen.queryByRole("textbox")).toBeNull();
      expect(handle().getAttribute("aria-valuenow")).toBe("48");
    });

    it("closes on Escape and returns focus to the System Log button", async () => {
      const { user, button } = await openLog();

      await user.keyboard("{Escape}");

      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(button);
    });

    it("closes on an outside click, and on the close button", async () => {
      const { user } = await openLog();
      await user.click(document.body);
      expect(panel()).toBeNull();

      await user.click(screen.getByRole("button", { name: /^System log/ }));
      await user.click(
        screen.getByRole("button", { name: "Close system log" }),
      );
      expect(panel()).toBeNull();
    });

    it("resizes with the keyboard between 35% and 70%", async () => {
      const { user } = await openLog();
      handle().focus();

      await user.keyboard("{ArrowUp}");
      expect(handle().getAttribute("aria-valuenow")).toBe("53");
      await user.keyboard("{End}");
      expect(handle().getAttribute("aria-valuenow")).toBe("70");
      await user.keyboard("{ArrowUp}");
      expect(handle().getAttribute("aria-valuenow")).toBe("70");
      await user.keyboard("{Home}{ArrowDown}");
      expect(handle().getAttribute("aria-valuenow")).toBe("35");
      expect(panel()?.getAttribute("style")).toContain("35vh");
    });

    it("opens the Active Terminal from one button, only where one exists", async () => {
      const onOpenTerminal = vi.fn();
      const { user } = await openLog(onOpenTerminal);

      await user.click(
        screen.getByRole("button", { name: "Open Active Terminal →" }),
      );

      expect(onOpenTerminal).toHaveBeenCalledOnce();
      expect(panel()).toBeNull();
    });

    it("has no terminal button when there is no Terminal", async () => {
      await openLog();
      expect(
        screen.queryByRole("button", { name: /Active Terminal/ }),
      ).toBeNull();
    });
  });

  it("timestamps real events for Engineer", () => {
    render(<StatusStrip mode="engineer" startedAt={null} />);

    act(() => store().openWindow(WINDOW));

    expect(
      screen.getByText(/^\[\d\d:\d\d:\d\d\] Contact opened\./),
    ).toBeTruthy();
  });
});
