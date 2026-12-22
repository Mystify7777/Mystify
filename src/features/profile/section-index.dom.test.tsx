// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PROFILE_ACCENT } from "@/features/profile/accent";
import { ProfileApp } from "@/features/profile/profile-app";
import { SectionIndex } from "@/features/profile/section-index";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const entries = [
  { id: "principles", title: "Engineering identity" },
  { id: "direction", title: "Where the work is now" },
  { id: "progression", title: "How the work progressed" },
  { id: "contributions", title: "Open source & community" },
];

const track = () =>
  document.querySelector<HTMLElement>("[data-section-track]")!;
const nav = () => screen.getByRole("navigation", { name: "Profile sections" });

/** jsdom has no layout, so say how wide the strip and its content are. */
function layout(width: number, content: number, left = 0) {
  const element = track();
  Object.defineProperty(element, "clientWidth", {
    value: width,
    configurable: true,
  });
  Object.defineProperty(element, "scrollWidth", {
    value: content,
    configurable: true,
  });
  element.scrollLeft = left;
  act(() => {
    fireEvent.scroll(element);
  });
}

describe("Profile section index overflow", () => {
  const setup = (onJump = vi.fn()) =>
    render(
      <SectionIndex
        entries={entries}
        accent={PROFILE_ACCENT.engineer}
        onJump={onJump}
      />,
    );

  it("shows no arrows or fades while every section fits", () => {
    setup();
    layout(600, 600);

    expect(nav().getAttribute("data-overflow")).toBe("none");
    expect(document.querySelector("[data-scroll]")).toBeNull();
    expect(document.querySelector("[data-fade]")).toBeNull();
  });

  it("shows that more sections are off to the right, and offers to scroll there", () => {
    setup();
    layout(300, 800);

    expect(nav().getAttribute("data-overflow")).toBe("end");
    expect(document.querySelector('[data-fade="end"]')).not.toBeNull();
    expect(document.querySelector('[data-scroll="end"]')).not.toBeNull();
    expect(document.querySelector('[data-scroll="start"]')).toBeNull();
  });

  it("shows both sides in the middle, and only the left at the end", () => {
    setup();
    layout(300, 800, 200);
    expect(nav().getAttribute("data-overflow")).toBe("both");
    expect(document.querySelector('[data-scroll="start"]')).not.toBeNull();
    expect(document.querySelector('[data-scroll="end"]')).not.toBeNull();

    layout(300, 800, 500);
    expect(nav().getAttribute("data-overflow")).toBe("start");
    expect(document.querySelector('[data-scroll="end"]')).toBeNull();
  });

  it("scrolls by most of a screenful, smoothly, and instantly for reduced motion", () => {
    setup();
    layout(300, 800);
    const scrollBy = vi.fn();
    track().scrollBy = scrollBy;

    fireEvent.click(document.querySelector('[data-scroll="end"]')!);
    expect(scrollBy).toHaveBeenLastCalledWith({
      left: 210,
      behavior: "smooth",
    });

    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    fireEvent.click(document.querySelector('[data-scroll="end"]')!);
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 210, behavior: "auto" });
  });

  it("keeps the chips and named scroll buttons accessible", () => {
    setup();
    layout(300, 800, 200);

    for (const chip of document.querySelectorAll("[data-jump]")) {
      expect(chip.tagName).toBe("BUTTON");
      expect(chip.hasAttribute("tabindex")).toBe(false);
      expect(chip.getAttribute("aria-hidden")).toBeNull();
    }
    for (const arrow of document.querySelectorAll("[data-scroll]")) {
      expect(arrow.getAttribute("tabindex")).toBeNull();
      expect(arrow.getAttribute("aria-hidden")).toBeNull();
      expect(arrow.getAttribute("aria-label")).toMatch(/^Scroll to/);
    }
    for (const fade of document.querySelectorAll("[data-fade]")) {
      expect(fade.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("still jumps to a section when a chip is chosen", () => {
    const onJump = vi.fn();
    setup(onJump);

    fireEvent.click(
      screen.getByRole("button", { name: "How the work progressed" }),
    );
    expect(onJump).toHaveBeenCalledWith("progression");
  });

  it("re-measures when the window is resized", () => {
    setup();
    layout(600, 600);
    expect(nav().getAttribute("data-overflow")).toBe("none");

    Object.defineProperty(track(), "clientWidth", {
      value: 200,
      configurable: true,
    });
    Object.defineProperty(track(), "scrollWidth", {
      value: 800,
      configurable: true,
    });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(nav().getAttribute("data-overflow")).toBe("end");
  });

  it("is the index the Profile uses", () => {
    render(<ProfileApp mode="engineer" intent={null} navigate={() => {}} />);
    expect(document.querySelector("[data-section-track]")).not.toBeNull();
    expect(
      Array.from(document.querySelectorAll("[data-jump]")).length,
    ).toBeGreaterThanOrEqual(3);
  });
});
