// @vitest-environment jsdom
import React from "react";
import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PROFILE_DEPTH } from "@/features/profile/depth";
import {
  initialsOf,
  ProfileApp,
  ProfileAvatar,
} from "@/features/profile/profile-app";
import { PROFILE_ACCENT } from "@/features/profile/accent";
import { sectionTitle } from "@/features/profile/sections";
import type { ObservatoryMode } from "@/lib/observatory-mode";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];
const renderProfile = (mode: ObservatoryMode) =>
  render(<ProfileApp mode={mode} intent={null} navigate={() => {}} />);

describe("Profile presentation: header", () => {
  it.each(MODES)("gives %s its own atmosphere on the same header", (mode) => {
    renderProfile(mode);
    const hero = document.querySelector(`[data-hero="${mode}"]`)!;
    expect(hero).not.toBeNull();
    const token = { recruiter: "amber", explorer: "violet", engineer: "cyan" }[
      mode
    ];
    expect(hero.className).toContain(`observatory-${token}`);
    expect(hero.getAttribute("data-hero")).toBe(mode);
    // The name and identity line are the real heading content, unchanged.
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      "Aryan Kumar",
    );
  });

  it("textures only Explorer (stars) and Engineer (grid)", () => {
    expect(PROFILE_ACCENT.recruiter.texture).toBe("");
    expect(PROFILE_ACCENT.explorer.texture).toContain("radial-gradient");
    expect(PROFILE_ACCENT.engineer.texture).toContain("linear-gradient");
  });

  it("falls back to initials when the photo file is missing", () => {
    render(
      <ProfileAvatar
        name="Aryan Kumar"
        accent={PROFILE_ACCENT.explorer}
        portrait={{ src: "/images/profile.webp", alt: "Aryan Kumar" }}
      />,
    );
    fireEvent.error(screen.getByRole("img", { name: "Aryan Kumar" }));
    const avatar = document.querySelector("[data-avatar]")!;
    expect(avatar.getAttribute("data-avatar")).toBe("monogram");
    const initials = avatar.querySelector("span")!;
    expect(initials.textContent).toBe("AK");
    expect(initials.getAttribute("aria-hidden")).toBe("true");
  });

  it("uses a configured portrait, described by its alt text", () => {
    render(
      <ProfileAvatar
        name="Aryan Kumar"
        accent={PROFILE_ACCENT.explorer}
        portrait={{ src: "/images/profile.webp", alt: "Aryan Kumar" }}
      />,
    );
    const picture = screen.getByRole("img", { name: "Aryan Kumar" });
    expect(picture.getAttribute("src")).toContain("/images/profile.webp");
    expect(
      document.querySelector("[data-avatar]")!.getAttribute("data-avatar"),
    ).toBe("portrait");
  });

  it("derives initials from the first and last word of a name", () => {
    expect(initialsOf("Aryan Kumar")).toBe("AK");
    expect(initialsOf("  ada  lovelace byron ")).toBe("AB");
    expect(initialsOf("Plato")).toBe("P");
    expect(initialsOf("")).toBe("");
  });
});

describe("Profile presentation: section index", () => {
  it.each(MODES)("lists %s's titled sections, in order", (mode) => {
    renderProfile(mode);
    const nav = screen.queryByRole("navigation", { name: "Profile sections" });
    const expected = PROFILE_DEPTH[mode].sections.filter(
      (id) => id !== "journey",
    );
    const rendered = new Set(
      Array.from(document.querySelectorAll("[data-section]")).map((el) =>
        el.getAttribute("data-section"),
      ),
    );
    const ids = expected.filter((id) => rendered.has(id));
    if (!nav) {
      expect(ids.length).toBeLessThan(3);
      return;
    }
    const chips = Array.from(nav.querySelectorAll("button")).map((button) => ({
      id: button.getAttribute("data-jump"),
      text: button.textContent,
    }));
    expect(chips.map((chip) => chip.id)).toEqual(ids);
    for (const chip of chips) {
      expect(chip.text).toBe(sectionTitle(chip.id as never, mode));
    }
  });

  it("uses Explorer's plain names and the others' framed ones", () => {
    expect(sectionTitle("principles", "explorer")).toBe("How I work");
    expect(sectionTitle("principles", "recruiter")).toBe(
      "Engineering identity",
    );
    expect(sectionTitle("journey", "recruiter")).toBeNull();
  });

  it("scrolls the chosen section into view, instantly when motion is reduced", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    window.matchMedia = vi.fn(() => ({
      matches: true,
    })) as unknown as typeof window.matchMedia;
    renderProfile("recruiter");

    const chip = document.querySelector<HTMLButtonElement>("[data-jump]")!;
    fireEvent.click(chip);

    expect(scroll).toHaveBeenCalledOnce();
    expect(scroll).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
    const id = chip.getAttribute("data-jump");
    expect(scroll.mock.contexts[0]).toBe(
      document.getElementById(`profile-${id}`),
    );
  });
});

describe("Profile presentation: decoration stays decoration", () => {
  it.each(MODES)(
    "hides every icon and texture from assistive technology (%s)",
    (mode) => {
      renderProfile(mode);
      for (const svg of document.querySelectorAll("svg")) {
        expect(svg.getAttribute("aria-hidden")).toBe("true");
      }
      const hero = document.querySelector("[data-hero]")!;
      expect(hero.querySelector("span[aria-hidden='true']")).not.toBeNull();
    },
  );

  it("adds no text of its own to lessons or steps (numbers are CSS counters)", () => {
    renderProfile("recruiter");
    const lessons = document.querySelectorAll(
      '[data-section="principles"] li[class*="counter-increment:lesson"]',
    );
    expect(lessons.length).toBeGreaterThan(0);
    for (const lesson of lessons) {
      expect(lesson.textContent).not.toMatch(/^\d/);
    }
  });

  it("staggers sections in once, and drops the motion for reduced-motion visitors", () => {
    renderProfile("recruiter");
    const sections = document.querySelectorAll<HTMLElement>("[data-section]");
    expect(sections[0].classList.contains("profile-rise")).toBe(true);
    expect(sections[0].style.getPropertyValue("--profile-i")).toBe("1");
    expect(sections[1].style.getPropertyValue("--profile-i")).toBe("2");

    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.profile-rise \{\s*animation: none;/,
    );
  });
});
