// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ModeSelector } from "@/components/modes/mode-selector";
import { AUTO_ENTER_SECONDS } from "@/components/modes/mode-gateway";
import { useObservatoryStore } from "@/state/use-observatory-store";

// One second per act: each tick schedules the next only after a re-render.
const tick = (seconds: number) => {
  for (let step = 0; step < seconds; step++)
    act(() => {
      vi.advanceTimersByTime(1000);
    });
};

beforeEach(() => {
  vi.useFakeTimers();
  act(() => useObservatoryStore.setState({ mode: null }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  act(() => useObservatoryStore.setState({ mode: null }));
});

describe("gateway auto-entry", () => {
  it("shows a countdown and enters Recruiter after six seconds", () => {
    expect(AUTO_ENTER_SECONDS).toBe(6);
    render(<ModeSelector />);

    expect(screen.getByText(/Entering Recruiter mode in/)).not.toBeNull();
    tick(5);
    expect(useObservatoryStore.getState().mode).toBeNull();
    expect(document.querySelector("[data-countdown]")?.textContent).toContain(
      "1",
    );

    tick(1);
    expect(useObservatoryStore.getState().mode).toBe("recruiter");
  });

  it("stops when the visitor presses a key, and never enters by itself", () => {
    render(<ModeSelector />);
    tick(2);

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(document.querySelector("[data-countdown]")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("cancelled");

    tick(30);
    expect(useObservatoryStore.getState().mode).toBeNull();
  });

  it("stops when the visitor clicks or taps", () => {
    render(<ModeSelector />);
    tick(3);

    fireEvent.pointerDown(screen.getByRole("radio", { name: /Explorer/ }));
    tick(30);

    expect(useObservatoryStore.getState().mode).toBeNull();
  });

  it("leaves the chosen perspective to the visitor's own Enter action", () => {
    render(<ModeSelector />);
    fireEvent.pointerDown(screen.getByRole("radio", { name: /Engineer/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Engineer/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Enter Engineer/ }));

    expect(useObservatoryStore.getState().mode).toBe("engineer");
  });
});
