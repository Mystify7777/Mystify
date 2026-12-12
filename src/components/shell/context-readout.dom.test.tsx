// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContextReadout, glitchText } from "@/components/shell/context-readout";
import { StatusBar } from "@/components/shell/status-bar";
import { useChaos } from "@/components/shell/chaos";
import { useObservatoryStore } from "@/state/use-observatory-store";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.motion;
  act(() => {
    useObservatoryStore.setState({
      mode: null,
      windows: [],
      activeWindowId: null,
    });
    useChaos.setState({ off: [] });
  });
});

describe("glitchText", () => {
  it("swaps only the requested number of non-space characters", () => {
    const text = "Welcome, Observer.";
    const out = glitchText(text, "#", 2, () => 0.5);

    expect(out).toHaveLength(text.length);
    expect([...out].filter((char) => char === "#").length).toBeGreaterThan(0);
    expect(
      [...out].filter((char, i) => char !== text[i]).length,
    ).toBeLessThanOrEqual(2);
    for (let i = 0; i < text.length; i++) {
      if (text[i] === " ") expect(out[i]).toBe(" ");
    }
  });

  it("never loops forever on text with too few characters", () => {
    expect(glitchText("a", "#", 3)).toBe("#");
    expect(glitchText("  ", "#", 3)).toBe("  ");
  });
});

describe("readout hover", () => {
  it("drops the signal for a moment in Recruiter, then settles", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ContextReadout mode="recruiter" />);
    const button = screen.getByRole("button", { name: "Welcome, Observer." });

    await user.hover(button);
    expect(button.textContent).not.toBe("Welcome, Observer.");
    expect(button.textContent).toHaveLength("Welcome, Observer.".length);
    // The accessible name never glitches.
    expect(button.getAttribute("aria-label")).toBe("Welcome, Observer.");

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(button.textContent).toBe("Welcome, Observer.");
  });

  it("holds the dropout longer in Explorer than in Recruiter", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<ContextReadout mode="explorer" />);
    const button = screen.getByRole("button");

    await user.hover(button);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(button.textContent).not.toBe("The observatory is watching.");
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(button.textContent).toBe("The observatory is watching.");
  });

  it("does not glitch when motion is reduced", async () => {
    document.documentElement.dataset.motion = "reduced";
    const user = userEvent.setup();
    render(<ContextReadout mode="recruiter" />);

    await user.hover(screen.getByRole("button"));

    expect(screen.getByRole("button").textContent).toBe("Welcome, Observer.");
  });

  it("never glitches in Engineer", async () => {
    const user = userEvent.setup();
    render(<ContextReadout mode="engineer" />);

    await user.hover(screen.getByRole("button"));

    expect(screen.getByRole("button").textContent).toBe(
      "Select a tool to inspect.",
    );
  });
});

describe("Explorer readout", () => {
  it("notices the Terminal being opened", () => {
    render(<ContextReadout mode="explorer" />);

    act(() => {
      useObservatoryStore.setState({
        windows: [
          {
            id: "terminal",
            title: "Terminal",
            appId: "terminal",
            isOpen: true,
            isMinimized: false,
          },
        ] as never,
        activeWindowId: "terminal",
      });
    });

    expect(screen.getByText("It noticed you opened this.")).toBeTruthy();
  });
});

describe("Engineer snapshot", () => {
  it("opens a five-line snapshot of real readings, and closes on Escape", async () => {
    const user = userEvent.setup();
    render(<ContextReadout mode="engineer" />);
    const trigger = screen.getByRole("button", {
      name: "Select a tool to inspect.",
    });

    await user.click(trigger);
    const card = screen.getByRole("dialog", { name: "Session snapshot" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    for (const label of [
      "Session",
      "Frame rate",
      "Connection",
      "Windows",
      "Interface",
    ]) {
      expect(card.textContent).toContain(label);
    }
    expect(card.querySelectorAll("dt")).toHaveLength(5);
    expect(card.textContent).toContain("Nothing here is a server reading.");
    expect(card.textContent).not.toMatch(/deploy|health|uptime/i);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on an outside click, and reports chaos honestly", async () => {
    const user = userEvent.setup();
    act(() => useChaos.setState({ off: ["background", "readout"] }));
    render(<ContextReadout mode="engineer" />);

    await user.click(screen.getByRole("button"));
    expect(screen.getByRole("dialog").textContent).toContain("2 of ");
    await user.click(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("diagnostics overlay", () => {
  const engineer = () => {
    act(() => useObservatoryStore.setState({ mode: "engineer" }));
    render(<StatusBar />);
  };

  it("toggles from the gear, and says what it is", async () => {
    const user = userEvent.setup();
    engineer();
    const gear = screen.getByRole("button", { name: "Diagnostics overlay" });
    expect(gear.getAttribute("aria-pressed")).toBe("false");
    expect(
      screen.queryByRole("region", { name: "Diagnostics overlay" }),
    ).toBeNull();

    await user.click(gear);
    const overlay = screen.getByRole("region", { name: "Diagnostics overlay" });
    expect(gear.getAttribute("aria-pressed")).toBe("true");
    expect(overlay.textContent).toContain("Viewport");
    expect(overlay.textContent).toContain("Version");

    await user.click(gear);
    expect(
      screen.queryByRole("region", { name: "Diagnostics overlay" }),
    ).toBeNull();
  });

  it("opens from the FPS readout too", async () => {
    const user = userEvent.setup();
    engineer();

    await user.click(screen.getByRole("button", { name: /^Frame rate:/ }));

    expect(
      screen.getByRole("region", { name: "Diagnostics overlay" }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Diagnostics overlay" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });
});
