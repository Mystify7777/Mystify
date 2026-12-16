// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import React from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { JourneyApp } from "@/features/journey/journey-app";
import { ProfileApp } from "@/features/profile/profile-app";
import { useObservatoryStore } from "@/state/use-observatory-store";

const store = () => useObservatoryStore.getState();
const register = (id: string, execute = vi.fn()) => {
  act(() => store().registerCommand({ id, label: id, execute }));
  return execute;
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
  delete document.documentElement.dataset.motion;
  act(() => useObservatoryStore.setState({ mode: null, commands: [] }));
});

describe("JourneyApp", () => {
  it("is one readable region with a chapter in the page for every step", () => {
    render(<JourneyApp />);

    expect(screen.getByRole("region", { name: "Journey story" })).toBeTruthy();
    expect(document.querySelectorAll("[data-chapter]")).toHaveLength(8);
    expect(screen.getByText("Trust decisions")).toBeTruthy();
    expect(
      screen.getByText("CyberShield taught: remove unnecessary product scope"),
    ).toBeTruthy();
  });

  it("says first that it is not a timeline", () => {
    render(<JourneyApp />);

    const framing = [...document.querySelectorAll("[data-framing]")];
    expect(framing.map((node) => node.textContent).join(" ")).toContain(
      "not a chronological timeline",
    );
    expect(
      framing[0].closest("[data-chapter]")?.getAttribute("data-chapter"),
    ).toBe("identity");
  });

  it("shows each statement's own source, beside it", () => {
    render(<JourneyApp />);

    const lesson = screen.getByText(
      "CyberShield taught: remove unnecessary product scope",
    ).parentElement!;
    expect(within(lesson).getByText(/§5\.3/)).toBeTruthy();
    // One source line per statement: 33 in all (see the model's own test).
    expect(document.querySelectorAll("[data-source]")).toHaveLength(33);
    // A scope chapter shows one for its project name as well as its title.
    const business = document.querySelector('[data-chapter="business"]')!;
    expect(
      business.querySelectorAll("[data-source]").length,
    ).toBeGreaterThanOrEqual(3);
    const project = within(business as HTMLElement).getAllByText(
      "StockSphere",
    )[0];
    expect(
      project.parentElement?.querySelector("[data-source]"),
    ).not.toBeNull();
    // The knowledge chapter has no lesson, so it shows none it did not earn.
    const knowledge = document.querySelector('[data-chapter="knowledge"]')!;
    expect(knowledge.textContent).not.toContain("taught");
  });
});

describe("tracking and progress", () => {
  /** Puts chapter `current` across the middle of a scroll area `height` tall. */
  const layout = (height: number, current: number) => {
    const box = (top: number, bottom: number) =>
      ({
        top,
        bottom,
        left: 0,
        right: 100,
        width: 100,
        height: bottom - top,
      }) as DOMRect;
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
      height,
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.hasAttribute("data-story")) return box(0, height);
        const index = Number(
          [...document.querySelectorAll("[data-chapter]")].indexOf(this),
        );
        // Each chapter is a screen tall; the current one spans the middle.
        const top = (index - current) * height - height * 0.25;
        return box(top, top + height);
      },
    );
  };

  it.each([
    ["a tall window", 900],
    ["a short window", 300],
  ])("follows the chapter at the middle of %s", async (_name, height) => {
    layout(height, 3);
    render(<JourneyApp />);
    const story = screen.getByRole("region", { name: "Journey story" });

    act(() => {
      story.dispatchEvent(new Event("scroll"));
    });

    await waitFor(() => expect(story.getAttribute("data-active")).toBe("3"));
    expect(screen.getByText("04 / 08")).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: /Chapter 3 · Business level/ })
        .getAttribute("aria-current"),
    ).toBe("step");
  });

  it("starts on the first chapter", () => {
    render(<JourneyApp />);

    expect(screen.getByText("01 / 08")).toBeTruthy();
  });
});

describe("chapter navigation", () => {
  it("scrolls the story itself, never the page around it", async () => {
    const scrollIntoView = vi.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    const pageScroll = vi.fn();
    window.scrollTo = pageScroll as unknown as typeof window.scrollTo;
    const scrollTo = vi.fn();
    render(<JourneyApp />);
    const story = screen.getByRole("region", { name: "Journey story" });
    story.scrollTo = scrollTo as unknown as typeof story.scrollTo;

    await userEvent.click(
      screen.getByRole("button", { name: /Chapter 3 · Business level/ }),
    );

    expect(scrollTo).toHaveBeenCalledOnce();
    expect(scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "smooth" }),
    );
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(pageScroll).not.toHaveBeenCalled();
  });

  it("stops below the sticky index, so a chapter's first line stays visible", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const at = (top: number, height: number) =>
          ({
            top,
            bottom: top + height,
            height,
            left: 0,
            right: 0,
            width: 0,
          }) as DOMRect;
        if (this.hasAttribute("data-story-nav")) return at(0, 40);
        if (this.getAttribute("data-chapter") === "business")
          return at(1500, 700);
        return at(0, 700);
      },
    );
    const scrollTo = vi.fn();
    render(<JourneyApp />);
    const story = screen.getByRole("region", { name: "Journey story" });
    story.scrollTo = scrollTo as unknown as typeof story.scrollTo;

    await userEvent.click(
      screen.getByRole("button", { name: /Chapter 3 · Business level/ }),
    );

    // 1500 from the story's top, less the 40px index that sits over it.
    expect(scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ top: 1460 }),
    );
  });

  it("jumps instead of gliding when motion is reduced here", async () => {
    document.documentElement.dataset.motion = "reduced";
    const scrollTo = vi.fn();
    render(<JourneyApp />);
    const story = screen.getByRole("region", { name: "Journey story" });
    story.scrollTo = scrollTo as unknown as typeof story.scrollTo;

    await userEvent.click(
      screen.getByRole("button", { name: /Chapter 2 · Product level/ }),
    );

    expect(scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "auto" }),
    );
  });
});

describe("reduced motion", () => {
  const css = fs.readFileSync(
    path.join(process.cwd(), "src/app/globals.css"),
    "utf8",
  );
  const block = (selector: string) =>
    css.match(
      new RegExp(`${selector.replace(/[[\]"]/g, "\\$&")}[^{]*\\{[^}]*\\}`, "g"),
    ) ?? [];

  it("turns off the stars, the reveal and the glow's fade under both controls", () => {
    const system = css.slice(
      css.indexOf("@media (prefers-reduced-motion: reduce)"),
    );
    for (const selector of [".story-stars", ".story-reveal"]) {
      expect(system).toContain(selector);
      expect(
        block(`html[data-motion="reduced"] ${selector}`).join(""),
      ).toContain("animation: none");
    }
    expect(system).toMatch(/\.story-glow\s*\{\s*transition: none/);
    expect(block('html[data-motion="reduced"] .story-glow').join("")).toContain(
      "transition: none",
    );
  });
});

describe("actions", () => {
  it("offers each project's own page, through the shell's command", async () => {
    const open = register("projects.open.cybershield");
    render(<JourneyApp />);

    await userEvent.click(
      screen.getByRole("button", { name: "Explore CyberShield" }),
    );

    expect(open).toHaveBeenCalledOnce();
    // A project the shell cannot open gets no button.
    expect(
      screen.queryByRole("button", { name: "Explore HaloTask Pro" }),
    ).toBeNull();
  });

  it("offers one button per AquaVeda version", () => {
    for (const v of ["v0", "v1", "v2"]) register(`projects.open.aquaveda-${v}`);
    render(<JourneyApp />);

    expect(
      screen.getAllByRole("button", { name: /^Explore AquaVeda v\d$/ }),
    ).toHaveLength(3);
  });

  it("ends with somewhere to go, only where it exists", async () => {
    const projects = register("projects.open");
    register("profile.open");
    render(<JourneyApp />);

    const group = screen.getByRole("group", { name: "Where to go next" });
    expect(
      within(group)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Browse the projects", "Read the Profile"]);

    await userEvent.click(
      within(group).getByRole("button", { name: "Browse the projects" }),
    );
    expect(projects).toHaveBeenCalledOnce();
  });

  it("offers nothing that is not there", () => {
    render(<JourneyApp />);

    expect(
      screen.queryByRole("group", { name: "Where to go next" }),
    ).toBeNull();
    expect(document.querySelector('[data-actions="projects"]')).toBeNull();
  });
});

describe("Journey link in the Profile", () => {
  it("tells Recruiter an immersive version exists, with a quick switch", async () => {
    act(() => useObservatoryStore.setState({ mode: "recruiter" }));
    render(<ProfileApp mode="recruiter" intent={null} navigate={() => {}} />);

    expect(screen.getByText(/immersive version/)).toBeTruthy();
    await userEvent.click(
      screen.getByRole("button", { name: "Switch to Explorer" }),
    );

    expect(useObservatoryStore.getState().mode).toBe("explorer");
  });

  it("opens the Journey for Explorer, and shows nothing without it", async () => {
    const open = vi.fn();
    const { rerender } = render(
      <ProfileApp mode="explorer" intent={null} navigate={() => {}} />,
    );
    expect(
      screen.queryByRole("button", { name: "Open the Journey" }),
    ).toBeNull();

    register("journey.open", open);
    rerender(<ProfileApp mode="explorer" intent={null} navigate={() => {}} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Open the Journey" }),
    );

    expect(open).toHaveBeenCalledOnce();
  });

  it("is not part of the Engineer profile", () => {
    render(<ProfileApp mode="engineer" intent={null} navigate={() => {}} />);

    expect(document.querySelector('[data-section="journey"]')).toBeNull();
  });
});
