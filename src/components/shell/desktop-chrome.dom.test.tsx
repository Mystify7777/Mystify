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
vi.mock("@/features/recruiter/boot-sequence", () => ({
  RecruiterBootSequence: ({ onComplete }: { onComplete: () => void }) => {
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

  it("explains an app that is not built, and opens nothing", async () => {
    const user = renderShell("recruiter");
    const assistant = dockButton("Assistant");

    expect(assistant.getAttribute("aria-disabled")).toBe("true");
    await user.click(assistant);

    expect(screen.getByText("Assistant isn't built yet.")).toBeTruthy();
    expect(useObservatoryStore.getState().windows).toEqual([]);
  });

  it("locks the Terminal outside Engineer, with a way to switch", async () => {
    const user = renderShell("recruiter");

    expect(dockButton("Terminal").getAttribute("data-state")).toBe(
      "restricted",
    );
    await user.click(dockButton("Terminal"));
    expect(
      screen.getByText("Terminal is available in Engineer mode."),
    ).toBeTruthy();
    expect(useObservatoryStore.getState().windows).toEqual([]);

    await user.click(screen.getByRole("button", { name: "Switch Mode" }));

    expect(useObservatoryStore.getState().mode).toBe("engineer");
    expect(dockButton("Terminal").getAttribute("data-state")).toBe("idle");
  });

  it("offers a mode switch for the restricted Engine Room", async () => {
    const user = renderShell("recruiter");

    await user.click(dockButton("Engine Room"));
    await user.click(screen.getByRole("button", { name: "Switch Mode" }));

    expect(useObservatoryStore.getState().mode).toBe("engineer");
    expect(dockButton("Engine Room").getAttribute("data-state")).toBe("active");
  });

  it("returns to the Engine Room by putting windows away", async () => {
    const user = renderShell("engineer");
    await user.click(dockButton("Projects"));

    await user.click(dockButton("Engine Room"));

    expect(useObservatoryStore.getState().windows[0]?.isMinimized).toBe(true);
  });
});

describe("recruiter panels and log strip", () => {
  const strip = () =>
    screen.getByRole("contentinfo", { name: "Session status" });

  it("shows the side panels only to recruiters, and collapses them", async () => {
    const user = renderShell("recruiter");
    const monitor = screen.getByRole("region", { name: "Session monitor" });

    expect(monitor.textContent).toContain("Not hardware telemetry");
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
