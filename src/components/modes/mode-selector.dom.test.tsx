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
  vi.restoreAllMocks();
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

  it("keeps countdown space until the first Enter click completes", () => {
    render(<ModeSelector />);
    const button = screen.getByRole("button", { name: /^Enter Recruiter/ });
    measureCountdownRow(42);
    fireEvent.pointerDown(button);
    expect(space()?.textContent).toBe("Automatic entry off");
    expect(useObservatoryStore.getState().mode).toBeNull();
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    expect(useObservatoryStore.getState().mode).toBe("recruiter");
  });

  it("does not enter on a cancelled touch", () => {
    render(<ModeSelector />);
    const button = screen.getByRole("button", { name: /^Enter Recruiter/ });
    fireEvent.pointerDown(button, { pointerType: "touch" });
    fireEvent.pointerCancel(button);
    tick(10);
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

// jsdom has no layout, so give the countdown row a measured height.
function measureCountdownRow(height: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      return {
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: 0,
        bottom: height,
        width: 0,
        height: this.hasAttribute("data-countdown") ? height : 0,
        toJSON: () => ({}),
      } as DOMRect;
    },
  );
}

const space = () => document.querySelector("[data-countdown-space]");

describe("gateway layout when the countdown is cancelled", () => {
  it("has no reserved space while the countdown is running", () => {
    measureCountdownRow(42);
    render(<ModeSelector />);

    expect(document.querySelector("[data-countdown]")).not.toBeNull();
    expect(space()).toBeNull();
  });

  it("keeps the row's measured height when a pointer takes over", () => {
    measureCountdownRow(42);
    render(<ModeSelector />);

    fireEvent.pointerDown(screen.getByRole("button", { name: /^Enter / }));

    // The row is gone, its space is not: the Enter button must not move
    // between pointer-down and pointer-up.
    expect(document.querySelector("[data-countdown]")).toBeNull();
    expect((space() as HTMLElement).style.height).toBe("42px");
  });

  it("keeps it for a key press too, so the keyboard does not shift the page", () => {
    measureCountdownRow(75);
    render(<ModeSelector />);

    fireEvent.keyDown(window, { key: "Tab" });

    expect(document.querySelector("[data-countdown]")).toBeNull();
    expect((space() as HTMLElement).style.height).toBe("75px");
  });

  it("keeps a fractional height exactly", () => {
    measureCountdownRow(41.5);
    render(<ModeSelector />);

    fireEvent.keyDown(window, { key: "Tab" });

    expect((space() as HTMLElement).style.height).toBe("41.5px");
  });

  it("is hidden from assistive technology, visibly labelled and not animated", () => {
    measureCountdownRow(42);
    render(<ModeSelector />);
    fireEvent.pointerDown(screen.getByRole("radio", { name: /Explorer/ }));

    const reserved = space() as HTMLElement;
    expect(reserved.getAttribute("aria-hidden")).toBe("true");
    expect(reserved.textContent).toBe("Automatic entry off");
    expect(reserved.className).not.toMatch(/transition|animate/);
    // The cancellation is still announced, once, through the status region.
    expect(screen.getByRole("status").textContent).toContain("cancelled");
  });

  it("holds the space through later choices and never enters by itself", () => {
    measureCountdownRow(42);
    render(<ModeSelector />);
    fireEvent.pointerDown(screen.getByRole("radio", { name: /Engineer/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Engineer/ }));
    tick(30);

    expect((space() as HTMLElement).style.height).toBe("42px");
    expect(useObservatoryStore.getState().mode).toBeNull();
  });

  it("reserves nothing when the row has no measurable height", () => {
    render(<ModeSelector />); // jsdom measures 0
    fireEvent.keyDown(window, { key: "Tab" });

    expect(space()).toBeNull();
  });

  it("reserves nothing for a visitor who never takes over, even at entry", () => {
    measureCountdownRow(42);
    render(<ModeSelector />);
    tick(AUTO_ENTER_SECONDS);

    expect(useObservatoryStore.getState().mode).toBe("recruiter");
    expect(space()).toBeNull();
  });
});
