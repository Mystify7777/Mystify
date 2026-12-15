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
  it.each(["recruiter", "explorer", "engineer"] as const)(
    "draws behind %s, and carries its mode",
    (mode) => {
      const { container } = render(<AmbientGeometry mode={mode} />);

      expect(field(container)?.getAttribute("data-mode")).toBe(mode);
      expect(container.querySelectorAll("svg.ambient-breathe")).toHaveLength(3);
    },
  );

  it("draws nothing before a mode is chosen", () => {
    const { container } = render(<AmbientGeometry mode={null} />);

    expect(field(container)).toBeNull();
  });

  it.each(["recruiter", "explorer", "engineer"] as const)(
    "is decoration in %s: hidden from assistive technology, no text, nothing to focus",
    (mode) => {
      const { container } = render(<AmbientGeometry mode={mode} />);

      expect(field(container)?.getAttribute("aria-hidden")).toBe("true");
      expect(container.textContent).toBe("");
      expect(
        container.querySelector("a, button, input, [tabindex]"),
      ).toBeNull();
    },
  );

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

  it("marks Explorer as the only mode that drifts", () => {
    const drift = (mode: "recruiter" | "explorer" | "engineer") => {
      const { container, unmount } = render(<AmbientGeometry mode={mode} />);
      const value = field(container)?.getAttribute("data-drift");
      unmount();
      return value;
    };

    expect(drift("explorer")).toBe("true");
    expect(drift("recruiter")).toBe("false");
    expect(drift("engineer")).toBe("false");
  });

  it("starts drifting in Explorer only after the idle period, and settles back on interaction", () => {
    const { container } = render(<AmbientGeometry mode="explorer" />);
    expect(field(container)?.getAttribute("data-idle")).toBe("false");

    act(() => void vi.advanceTimersByTime(IDLE_MS + 1));
    expect(field(container)?.getAttribute("data-idle")).toBe("true");

    act(() => void window.dispatchEvent(new Event("pointermove")));
    expect(field(container)?.getAttribute("data-idle")).toBe("false");
  });

  it.each(["recruiter", "engineer"] as const)(
    "never goes idle in %s, and does not even listen for activity",
    (mode) => {
      const add = vi.spyOn(window, "addEventListener");
      const { container } = render(<AmbientGeometry mode={mode} />);

      act(() => void vi.advanceTimersByTime(IDLE_MS * 3));

      expect(field(container)?.getAttribute("data-idle")).toBe("false");
      expect(add.mock.calls.map(([name]) => name)).not.toContain("pointermove");
      expect(vi.getTimerCount()).toBe(0);
      add.mockRestore();
    },
  );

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

  it("sits inside the environment backdrop in every mode, and not at the gateway", () => {
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      const { container, unmount } = render(
        <EnvironmentBackground mode={mode} />,
      );
      expect(
        container.querySelector(".observatory-env .ambient-geometry"),
        mode,
      ).not.toBeNull();
      unmount();
    }
    const gateway = render(<EnvironmentBackground mode={null} />);
    expect(gateway.container.querySelector(".ambient-geometry")).toBeNull();
  });
});
