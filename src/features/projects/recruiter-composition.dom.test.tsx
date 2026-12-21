// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectsApp } from "@/features/projects/projects-app";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

const setMode = (mode: ObservatoryMode | null) =>
  act(() => useObservatoryStore.setState({ mode }));

beforeEach(() => setMode("recruiter"));
afterEach(() => {
  cleanup();
  setMode(null);
});

const toggle = () =>
  screen.getByRole("button", { name: /More evidence and decisions/ });
const expand = async () => userEvent.setup().click(toggle());

describe("Recruiter project detail: Level 1 snapshot", () => {
  it("shows title, problem and solution, stack and status without expanding anything", () => {
    render(<ProjectsApp projectId="halotask" />);

    expect(
      screen.getByRole("heading", { level: 2, name: "HaloTask Pro" }),
    ).toBeTruthy();
    expect(screen.getByText(/lose work or report it as saved/)).toBeTruthy();
    expect(screen.getByText(/replayed to the server/)).toBeTruthy();
    const stack = within(screen.getByRole("list", { name: "Tech stack" }));
    expect(stack.getByText("React")).toBeTruthy();
    expect(stack.getByText("IndexedDB")).toBeTruthy();
    expect(document.querySelector("article")!.textContent).toMatch(/Active/);
  });

  it("shows the contribution and one proof before anything is expanded", () => {
    render(<ProjectsApp projectId="halotask" />);

    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByText(/^Sole developer: took it/)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /how offline changes survive/ }),
    ).toBeTruthy();
    expect(screen.queryByText("What it demonstrates")).toBeNull();
  });

  it("says plainly when nothing has been authored for a project", () => {
    render(<ProjectsApp projectId="devlens" />);

    expect(screen.getByText("Not recorded for this project yet.")).toBeTruthy();
    expect(screen.queryByText("Proof")).toBeNull();
    expect(screen.queryByText("Problem")).toBeNull();
  });

  it("has no technical layer sequence or visualization in Recruiter", () => {
    render(<ProjectsApp projectId="cybershield" />);

    expect(document.querySelector("[data-layer]")).toBeNull();
    expect(document.querySelector("figure[data-lens]")).toBeNull();
  });

  it("offers launch from the shared actions, never on its own", () => {
    const onLaunchLive = vi.fn();
    render(<ProjectsApp projectId="halotask" onLaunchLive={onLaunchLive} />);

    expect(onLaunchLive).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Open project" })).toBeTruthy();
  });
});

describe("Recruiter project detail: Level 2 contribution and evidence", () => {
  it("shows the owner's contribution wording and what the sources back", async () => {
    render(<ProjectsApp projectId="halotask" />);
    await expand();

    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(
      screen.getByText(
        /I built HaloTask Pro with assistance from Claude and ChatGPT/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "How it got here" }),
    ).toBeTruthy();
    expect(screen.queryByText(/259/)).toBeNull();
    const demonstrates = screen.getByRole("heading", {
      name: "What it demonstrates",
    }).nextElementSibling as HTMLElement;
    expect(within(demonstrates).getByText("Offline task queue")).toBeTruthy();
    // A capability states its own limit.
    expect(
      within(demonstrates).getByText(/project edits do not work offline/),
    ).toBeTruthy();
    // Every claim links out, safely.
    for (const link of demonstrates.querySelectorAll("a")) {
      expect(link.getAttribute("href")).toMatch(/^https:\/\//);
      expect(link.getAttribute("rel")).toContain("noopener");
    }
    // Decisions come from the case study only where the registry has none.
    expect(screen.getByText("Reminder emails are at-most-once")).toBeTruthy();
  });

  it("keeps team work distinct in the contribution wording", async () => {
    render(<ProjectsApp projectId="cybershield" />);
    await expand();

    expect(
      screen.getByText(
        /Project lead and primary developer; built the application/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(/Aditya contributed selected frontend work/),
    ).toBeTruthy();
    // CyberShield's decisions are registry records, not repeated authored copy.
    expect(
      screen.getByRole("heading", { name: "Decisions that shaped it" }),
    ).toBeTruthy();
    expect(screen.queryByText("Reminder emails are at-most-once")).toBeNull();
  });

  it("links each registry decision to its sources", async () => {
    for (const id of ["cybershield", "aquaveda-v2"]) {
      const { unmount } = render(<ProjectsApp projectId={id} />);
      await expand();

      const list = screen.getByRole("heading", {
        name: "Decisions that shaped it",
      }).nextElementSibling as HTMLElement;
      const items = [...list.querySelectorAll("li")];
      expect(items.length).toBeGreaterThan(0);
      for (const item of items) {
        const links = item.querySelectorAll("a");
        expect(links.length, item.textContent ?? "").toBeGreaterThan(0);
        for (const link of links) {
          expect(link.getAttribute("href")).toMatch(/^https:\/\//);
        }
      }
      expect(screen.queryByText("No source linked yet.")).toBeNull();
      unmount();
    }
  });

  it("says when there is no evidence at all", async () => {
    render(<ProjectsApp projectId="devlens" />);
    await expand();

    expect(
      screen.getByText(/No supporting evidence has been recorded/),
    ).toBeTruthy();
    expect(screen.queryByText("What it demonstrates")).toBeNull();
  });

  it("collapses again", async () => {
    const user = userEvent.setup();
    render(<ProjectsApp projectId="halotask" />);
    await user.click(toggle());
    await user.click(toggle());

    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("What it demonstrates")).toBeNull();
  });
});

describe("Recruiter project detail: AquaVeda version history", () => {
  it("keeps v2 as the current entry and the older versions reachable", async () => {
    const user = userEvent.setup();
    const onSelectProject = vi.fn();
    render(
      <ProjectsApp projectId="aquaveda-v2" onSelectProject={onSelectProject} />,
    );

    const history = within(
      screen.getByRole("navigation", { name: "Version history" }),
    );
    expect(history.getByText(/v2/).getAttribute("aria-current")).toBe("true");
    expect(history.getByRole("button", { name: /v0 · Archived/ })).toBeTruthy();
    expect(history.getByRole("button", { name: /v1/ })).toBeTruthy();

    await user.click(history.getByRole("button", { name: /v0/ }));
    expect(onSelectProject).toHaveBeenCalledWith("aquaveda-v0");

    expect(
      screen.getByText(/primary contributors Aditya, Shubham and Manshi/),
    ).toBeTruthy();
  });

  it("shows no version history for a project that never had versions", () => {
    render(<ProjectsApp projectId="halotask" />);
    expect(
      screen.queryByRole("navigation", { name: "Version history" }),
    ).toBeNull();
  });

  it("leaves Explorer and Engineer on the shared layers", () => {
    setMode("explorer");
    render(<ProjectsApp projectId="halotask" />);

    expect(document.querySelector("[data-layer]")).not.toBeNull();
    expect(
      screen.queryByRole("button", { name: /More evidence and decisions/ }),
    ).toBeNull();
  });
});
