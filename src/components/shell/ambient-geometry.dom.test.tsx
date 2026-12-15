// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AmbientGeometry } from "./ambient-geometry";
import { EnvironmentBackground } from "./environment-background";
import { IDLE_MS } from "./use-idle";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

const field = (container: HTMLElement) =>
  container.querySelector(".ambient-geometry");

describe("ambient geometry", () => {
  it("draws only behind Explorer", () => {
    for (const mode of ["recruiter", "engineer", null] as const) {
      const { container, unmount } = render(<AmbientGeometry mode={mode} />);
      expect(field(container), String(mode)).toBeNull();
      unmount();
    }
    const { container } = render(<AmbientGeometry mode="explorer" />);
    expect(field(container)).not.toBeNull();
  });

  it("is decoration: hidden from assistive technology, no text, three layers", () => {
    const { container } = render(<AmbientGeometry mode="explorer" />);

    expect(field(container)?.getAttribute("aria-hidden")).toBe("true");
    expect(container.textContent).toBe("");
    expect(container.querySelectorAll("svg.ambient-breathe")).toHaveLength(3);
    expect(container.querySelector("a, button, input, [tabindex]")).toBeNull();
  });

  it("gives each layer its own cycle and phase, so they never breathe together", () => {
    const { container } = render(<AmbientGeometry mode="explorer" />);
    const styles = [...container.querySelectorAll<SVGElement>("svg")].map(
      (svg) => [
        svg.style.getPropertyValue("--breath"),
        svg.style.getPropertyValue("--breath-delay"),
      ],
    );

    expect(new Set(styles.map(([cycle]) => cycle)).size).toBe(3);
    expect(new Set(styles.map(([, delay]) => delay)).size).toBe(3);
  });

  it("starts drifting only after the idle period, and settles back on interaction", () => {
    const { container } = render(<AmbientGeometry mode="explorer" />);
    expect(field(container)?.getAttribute("data-idle")).toBe("false");

    act(() => void vi.advanceTimersByTime(IDLE_MS + 1));
    expect(field(container)?.getAttribute("data-idle")).toBe("true");

    act(() => void window.dispatchEvent(new Event("pointermove")));
    expect(field(container)?.getAttribute("data-idle")).toBe("false");
  });

  it("pauses while the tab is hidden and resumes when it is back", () => {
    const hidden = vi.spyOn(document, "hidden", "get");
    hidden.mockReturnValue(false);
    const { container } = render(<AmbientGeometry mode="explorer" />);
    expect(field(container)?.getAttribute("data-paused")).toBe("false");

    hidden.mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(field(container)?.getAttribute("data-paused")).toBe("true");

    hidden.mockReturnValue(false);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(field(container)?.getAttribute("data-paused")).toBe("false");
    hidden.mockRestore();
  });

  it("changes nothing but a data attribute when idle: no content, no focus", () => {
    const { container } = render(<AmbientGeometry mode="explorer" />);
    const before = container.innerHTML.replace(/data-idle="\w+"/, "");

    act(() => void vi.advanceTimersByTime(IDLE_MS + 1));

    expect(container.innerHTML.replace(/data-idle="\w+"/, "")).toBe(before);
    expect(document.activeElement).toBe(document.body);
  });

  it("sits inside the environment backdrop for Explorer only", () => {
    const explorer = render(<EnvironmentBackground mode="explorer" />);
    expect(
      explorer.container.querySelector(".observatory-env .ambient-geometry"),
    ).not.toBeNull();
    explorer.unmount();

    const engineer = render(<EnvironmentBackground mode="engineer" />);
    expect(engineer.container.querySelector(".ambient-geometry")).toBeNull();
  });
});
