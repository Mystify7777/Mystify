// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { useSessionLog } from "@/components/shell/session-log";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

vi.mock("@/features/observatory-boot/boot-sequence", () => ({
  ObservatoryBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));
vi.mock("@/features/mode-boot", () => ({
  ModeBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));

const reset = (mode: ObservatoryMode | null) =>
  act(() => {
    useSessionLog.setState({ entries: [] });
    useObservatoryStore.setState({
      mode,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    });
  });

const renderShell = (mode: ObservatoryMode) => {
  window.localStorage.setItem("observatory.mode", mode);
  reset(mode);
  render(<ObservatoryShell />);
  return userEvent.setup();
};

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  reset(null);
});

const dock = () =>
  within(screen.getByRole("navigation", { name: "Applications" }));
const dockButton = (name: string) => dock().getByRole("button", { name });

describe("dock", () => {
  it.each(["Profile", "Lab", "Credentials"])("opens %s", async (title) => {
    const user = renderShell("explorer");

    await user.click(dockButton(title));

    expect(screen.getByRole("region", { name: title })).toBeTruthy();
    expect(dockButton(title).getAttribute("data-state")).toBe("active");
  });

  it.each([
    ["recruiter", "Get Help"],
    ["explorer", "Observatory Guide"],
    ["engineer", "System Assistant"],
  ] as const)(
    "opens the Assistant in %s mode, named %s",
    async (mode, name) => {
      const user = renderShell(mode);
      const assistant = dockButton("Assistant");

      expect(assistant.getAttribute("aria-disabled")).toBeNull();
      await user.click(assistant);

      expect(screen.getByRole("region", { name })).toBeTruthy();
      expect(assistant.getAttribute("data-state")).toBe("active");
    },
  );

  it("opens the Assistant from the Explorer log's hint button", async () => {
    const user = renderShell("explorer");

    await user.click(screen.getByRole("button", { name: /^Hint/ }));

    expect(
      screen.getByRole("region", { name: "Observatory Guide" }),
    ).toBeTruthy();
  });

  it("opens the Terminal from the dock in Recruiter too", async () => {
    const user = renderShell("recruiter");

    expect(dockButton("Terminal").getAttribute("data-state")).toBe("idle");
    await user.click(dockButton("Terminal"));

    expect(document.querySelector('[data-window="terminal"]')).not.toBeNull();
    expect(dockButton("Terminal").getAttribute("data-state")).toBe("active");
  });

  it("keeps the Terminal window, and what it printed, across a mode change", async () => {
    const user = renderShell("explorer");
    await user.click(dockButton("Terminal"));
    await user.type(
      screen.getByRole("textbox", { name: "Terminal input" }),
      "status{Enter}",
    );

    act(() => useObservatoryStore.getState().setMode("recruiter"));

    const open = useObservatoryStore
      .getState()
      .windows.filter((item) => item.isOpen)
      .map((item) => item.id);
    expect(open).toContain("terminal");
    expect(
      screen.getByRole("log", { name: "Terminal output" }).textContent,
    ).toContain("› status");
  });

  it("opens the Terminal from the dock in Explorer", async () => {
    const user = renderShell("explorer");

    expect(dockButton("Terminal").getAttribute("data-state")).toBe("idle");
    await user.click(dockButton("Terminal"));

    expect(document.querySelector('[data-window="terminal"]')).not.toBeNull();
    expect(dockButton("Terminal").getAttribute("data-state")).toBe("active");
  });

  it("offers a mode switch for the restricted Engine Room", async () => {
    const user = renderShell("recruiter");

    await user.click(dockButton("Engine Room"));
    await user.click(screen.getByRole("button", { name: "Switch Mode" }));

    expect(useObservatoryStore.getState().mode).toBe("engineer");
    expect(dockButton("Engine Room").getAttribute("data-state")).toBe("idle");
  });

  it("opens the Engine Room as a window from the dock", async () => {
    const user = renderShell("engineer");
    expect(screen.queryByRole("region", { name: "Engine Room" })).toBeNull();

    await user.click(dockButton("Engine Room"));
    expect(screen.getByRole("region", { name: "Engine Room" })).toBeTruthy();
    expect(dockButton("Engine Room").getAttribute("data-state")).toBe("active");

    await user.click(dockButton("Projects"));
    await user.click(dockButton("Engine Room"));
    expect(
      useObservatoryStore
        .getState()
        .windows.filter((item) => item.id === "engine-room"),
    ).toHaveLength(1);
  });

  it("suspends a mode-only window instead of closing it, and brings it back", async () => {
    const user = renderShell("engineer");
    await user.click(dockButton("Lab"));
    await user.click(dockButton("Engine Room"));
    await user.click(screen.getByRole("button", { name: "By project" }));
    await user.click(screen.getByRole("button", { name: "Failure paths" }));
    expect(
      screen
        .getByRole("button", { name: "Failure paths" })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    act(() => useObservatoryStore.getState().setMode("explorer"));

    // Shared window untouched; Engine Room out of reach but not forgotten.
    expect(screen.getByRole("region", { name: "Lab" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Engine Room" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Failure paths" })).toBeNull();
    expect(dockButton("Lab").getAttribute("data-state")).not.toBe("idle");
    const suspended = useObservatoryStore
      .getState()
      .windows.find((item) => item.id === "engine-room");
    expect(suspended).toMatchObject({ isOpen: false, isSuspended: true });

    act(() => useObservatoryStore.getState().setMode("engineer"));

    await user.click(dockButton("Engine Room"));
    expect(screen.getByRole("region", { name: "Engine Room" })).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Failure paths" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    await user.click(dockButton("Lab"));
    expect(screen.getByRole("region", { name: "Lab" })).toBeTruthy();
  });

  it("starts Explorer on a quiet desktop and opens Discover from the dock", async () => {
    const user = renderShell("explorer");
    expect(document.querySelector("[data-explorer-card]")).toBeNull();
    expect(useObservatoryStore.getState().windows).toEqual([]);

    await user.click(dockButton("Discover"));

    expect(screen.getByRole("region", { name: "Discover" })).toBeTruthy();
    expect(
      document.querySelectorAll("[data-explorer-card]").length,
    ).toBeGreaterThan(0);
    await user.click(dockButton("Discover"));
    expect(
      useObservatoryStore
        .getState()
        .windows.filter((item) => item.id === "discover"),
    ).toHaveLength(1);
  });

  it("keeps windows already open when entering Explorer", async () => {
    const user = renderShell("recruiter");
    await user.click(dockButton("Lab"));
    const before = useObservatoryStore
      .getState()
      .windows.find((item) => item.id === "lab");

    act(() => useObservatoryStore.getState().setMode("explorer"));

    expect(screen.getByRole("region", { name: "Lab" })).toBeTruthy();
    const after = useObservatoryStore
      .getState()
      .windows.filter((item) => item.id === "lab");
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ isOpen: true, zIndex: before?.zIndex });
  });

  it("keeps one window per app through repeated switches", () => {
    const user = renderShell("engineer");
    void user;
    act(() =>
      useObservatoryStore.getState().openWindow({
        id: "engine-room",
        title: "Engine Room",
        appId: "engine-room",
      }),
    );
    const modes = ["recruiter", "engineer", "explorer", "engineer"] as const;
    for (const next of modes) {
      act(() => useObservatoryStore.getState().setMode(next));
    }

    const windows = useObservatoryStore
      .getState()
      .windows.filter((item) => item.id === "engine-room");
    expect(windows).toHaveLength(1);
    expect(windows[0]).toMatchObject({ isOpen: true, isSuspended: false });
  });

  it("does not count a suspended window against the mode's limit", async () => {
    const user = renderShell("engineer");
    await user.click(dockButton("Engine Room"));
    act(() => useObservatoryStore.getState().setMode("recruiter"));

    const open = useObservatoryStore
      .getState()
      .windows.filter((item) => item.isOpen);
    expect(open.map((item) => item.id)).not.toContain("engine-room");
    expect(useObservatoryStore.getState().activeWindowId).not.toBe(
      "engine-room",
    );
  });
});

describe("recruiter panels and log strip", () => {
  const strip = () =>
    screen.getByRole("contentinfo", { name: "Session status" });

  it("shows the side panels only to recruiters, and collapses them", async () => {
    const user = renderShell("recruiter");
    const monitor = screen.getByRole("region", { name: "Session monitor" });

    expect(monitor.textContent).toContain("Time here resets when you reload.");
    await user.click(
      within(monitor).getByRole("button", { name: "Session monitor" }),
    );
    expect(monitor.textContent).not.toContain("Time here");

    act(() => useObservatoryStore.getState().setMode("explorer"));
    expect(
      screen.queryByRole("region", { name: "Session monitor" }),
    ).toBeNull();
  });

  it("logs the window that is actually open", async () => {
    const user = renderShell("engineer");
    expect(strip().textContent).toContain("Interface ready.");

    await user.click(dockButton("Projects"));

    expect(strip().textContent).toContain("Projects opened.");
    expect(strip().textContent).toContain("Engineer (your choice)");
  });

  it.each([
    ["recruiter", "true"],
    ["engineer", "false"],
  ] as const)("fades after idling in %s mode: %s", (mode, quiet) => {
    vi.useFakeTimers();
    window.localStorage.setItem("observatory.mode", mode);
    reset(mode);
    render(<ObservatoryShell />);

    act(() => vi.advanceTimersByTime(6_000));

    expect(strip().getAttribute("data-quiet")).toBe(quiet);
    vi.useRealTimers();
  });
});
