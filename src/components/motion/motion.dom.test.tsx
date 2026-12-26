// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Collapse } from "./collapse";
import { motionAllowed } from "./use-motion-allowed";

function systemPrefersReduced(matches: boolean) {
  window.matchMedia = (() => ({
    matches,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.motion;
  // @ts-expect-error jsdom has no matchMedia of its own.
  delete window.matchMedia;
});

describe("motionAllowed", () => {
  it("stays still when the preference cannot be read", () => {
    expect(motionAllowed()).toBe(false);
  });

  it("follows the system setting and the in-app toggle", () => {
    systemPrefersReduced(false);
    expect(motionAllowed()).toBe(true);
    document.documentElement.dataset.motion = "reduced";
    expect(motionAllowed()).toBe(false);
    delete document.documentElement.dataset.motion;
    systemPrefersReduced(true);
    expect(motionAllowed()).toBe(false);
  });
});

describe("Collapse", () => {
  it("releases the height constraint when reduced motion interrupts opening", () => {
    systemPrefersReduced(false);
    const panel = (open: boolean) => (
      <Collapse id="transition" open={open}>
        Project details
      </Collapse>
    );
    const { rerender } = render(panel(false));
    rerender(panel(true));
    const body = document.getElementById("transition")!;
    expect(body.style.overflow).toBe("hidden");
    document.documentElement.dataset.motion = "reduced";
    rerender(panel(true));
    expect(body.hidden).toBe(false);
    expect(body.style.overflow).toBe("");
    expect(body.style.height).toBe("");
    expect(body.style.opacity).toBe("");
  });

  it("hides a closed body at once without motion", () => {
    const view = (open: boolean) => (
      <Collapse id="body" open={open}>
        <button type="button">Inside</button>
      </Collapse>
    );
    const { rerender } = render(view(true));
    expect(screen.queryByRole("button")).toBeTruthy();
    rerender(view(false));
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.getElementById("body")?.hidden).toBe(true);
  });
});
