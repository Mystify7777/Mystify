// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EnvironmentBackground } from "./environment-background";
import { Stardust, STARDUST_IDLE_MS } from "./stardust";
import { createStars, shootingDelay, starAt } from "./stardust-field";

const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", () => ({
    matches: reduced,
    addEventListener() {},
    removeEventListener() {},
  }));

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no canvas; the component must simply draw nothing.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  motion(false);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("stardust", () => {
  it("sits behind each mode as decoration, and not at the gateway", () => {
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      const { container, unmount } = render(
        <EnvironmentBackground mode={mode} />,
      );
      const sky = container.querySelector("canvas.stardust");
      expect(sky?.getAttribute("data-mode"), mode).toBe(mode);
      expect(sky?.getAttribute("aria-hidden")).toBe("true");
      unmount();
    }
    const gateway = render(<EnvironmentBackground mode={null} />);
    expect(gateway.container.querySelector("canvas")).toBeNull();
  });

  it("brightens after thirty idle seconds and settles on input", () => {
    const { container } = render(<Stardust mode="recruiter" />);
    const idle = () =>
      container.querySelector("canvas")?.getAttribute("data-idle");

    act(() => void vi.advanceTimersByTime(STARDUST_IDLE_MS + 1));
    expect(idle()).toBe("true");
    act(() => void window.dispatchEvent(new Event("pointermove")));
    expect(idle()).toBe("false");
  });

  it("does not go idle with reduced motion", () => {
    motion(true);
    const { container } = render(<Stardust mode="explorer" />);

    act(() => void vi.advanceTimersByTime(STARDUST_IDLE_MS * 2));

    expect(container.querySelector("canvas")?.getAttribute("data-idle")).toBe(
      "false",
    );
  });
});

describe("stardust field", () => {
  it("is the same sky every time, calmest in Recruiter, sparser on phones", () => {
    expect(createStars("explorer", false)).toEqual(
      createStars("explorer", false),
    );
    const [recruiter, engineer, explorer] = (
      ["recruiter", "engineer", "explorer"] as const
    ).map((mode) => createStars(mode, false).length);
    expect(recruiter).toBeLessThan(engineer);
    expect(engineer).toBeLessThan(explorer);
    expect(createStars("explorer", true).length).toBeLessThan(explorer);
  });

  it("moves visibly within five seconds and never leaves the field", () => {
    for (const star of createStars("recruiter", false)) {
      const start = starAt(star, 0, 800, 600);
      const later = starAt(star, 5, 800, 600);
      expect(later).not.toEqual(start);
      expect(later.x).toBeGreaterThanOrEqual(0);
      expect(later.x).toBeLessThan(800);
      expect(later.y).toBeGreaterThanOrEqual(0);
      expect(later.y).toBeLessThan(600);
    }
  });

  it("sends the first shooting star early and the rest rarely", () => {
    expect(shootingDelay(true, () => 1)).toBeLessThanOrEqual(12);
    expect(shootingDelay(false, () => 0)).toBeGreaterThanOrEqual(25);
  });
});
