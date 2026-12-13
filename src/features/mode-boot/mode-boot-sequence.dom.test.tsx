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
import { MODE_BOOT } from "./content";
import { ModeBootSequence } from "./mode-boot-sequence";

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("framer-motion")>()),
  useReducedMotion: () => motion.reduced,
}));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  motion.reduced = false;
  cleanup();
});

describe.each(["recruiter", "explorer", "engineer"] as const)(
  "%s boot",
  (mode) => {
    it("names its own mode and says what it is doing, once, for a screen reader", () => {
      render(<ModeBootSequence mode={mode} onComplete={() => {}} />);

      expect(
        screen.getByRole("heading", { name: MODE_BOOT[mode].title }),
      ).toBeTruthy();
      expect(screen.getByText(MODE_BOOT[mode].tagline)).toBeTruthy();
      expect(screen.getByRole("status").textContent).toBe(
        MODE_BOOT[mode].announcement,
      );
    });

    it("finishes by itself, once, and well inside two seconds", () => {
      const onComplete = vi.fn();
      render(<ModeBootSequence mode={mode} onComplete={onComplete} />);

      act(() => vi.advanceTimersByTime(MODE_BOOT[mode].durationMs - 1));
      expect(onComplete).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(2));
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(MODE_BOOT[mode].durationMs).toBeLessThanOrEqual(1500);
    });

    it("offers Skip from the first frame and skips with Escape", () => {
      const onComplete = vi.fn();
      render(<ModeBootSequence mode={mode} onComplete={onComplete} />);

      fireEvent.click(screen.getByRole("button", { name: "Skip" }));
      fireEvent.keyDown(window, { key: "Escape" });

      expect(onComplete).toHaveBeenCalledTimes(2);
    });

    it("does not take focus, so it cannot trap it", () => {
      render(<ModeBootSequence mode={mode} onComplete={() => {}} />);

      expect(document.activeElement).toBe(document.body);
    });

    it("hands focus to the desktop if Skip had it when it went away", () => {
      const surface = document.createElement("div");
      surface.setAttribute("data-shell-surface", "");
      surface.tabIndex = -1;
      document.body.append(surface);
      const { unmount } = render(
        <ModeBootSequence mode={mode} onComplete={() => {}} />,
      );
      screen.getByRole("button", { name: "Skip" }).focus();

      unmount();

      expect(document.activeElement).toBe(surface);
      surface.remove();
    });

    it("hides its drawing from assistive technology", () => {
      const { container } = render(
        <ModeBootSequence mode={mode} onComplete={() => {}} />,
      );

      expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
        "true",
      );
    });

    it("shows no progress figure and makes no claim about work or health", () => {
      const { container } = render(
        <ModeBootSequence mode={mode} onComplete={() => {}} />,
      );
      const text = container.textContent ?? "";

      expect(text).not.toMatch(/\d|%/);
      expect(text).not.toMatch(
        /loading|scanning|initiali[sz]|connect(ed|ing)|healthy|online|latency|discover(ed|ies)|found|telemetry|\bfps\b/i,
      );
      expect(
        container.querySelector('[role="progressbar"], progress'),
      ).toBeNull();
    });

    it("does not play with reduced motion: nothing shown, finished at once", () => {
      motion.reduced = true;
      const onComplete = vi.fn();
      const { container } = render(
        <ModeBootSequence mode={mode} onComplete={onComplete} />,
      );

      expect(container.firstChild).toBeNull();
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
  },
);

describe("the three entrances look different", () => {
  it("differ in title, caption and accent", () => {
    const modes = Object.values(MODE_BOOT);
    expect(new Set(modes.map((m) => m.title)).size).toBe(3);
    expect(new Set(modes.map((m) => m.tagline)).size).toBe(3);
    expect(MODE_BOOT.recruiter.accent.text).toBe("text-observatory-amber");
    expect(MODE_BOOT.explorer.accent.text).toBe("text-observatory-violet");
    expect(MODE_BOOT.engineer.accent.text).toBe("text-observatory-cyan");
  });

  it("draw three different pictures", () => {
    const drawing = (mode: "recruiter" | "explorer" | "engineer") => {
      const { container, unmount } = render(
        <ModeBootSequence mode={mode} onComplete={() => {}} />,
      );
      const svg = container.querySelector("svg")!.innerHTML.length;
      unmount();
      return svg;
    };
    expect(
      new Set(
        ["recruiter", "explorer", "engineer"].map((m) => drawing(m as never)),
      ).size,
    ).toBe(3);
  });
});
