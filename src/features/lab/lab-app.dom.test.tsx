// @vitest-environment jsdom
import React, { useState } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AppIntent } from "@/components/shell/apps/contract";
import { LabApp } from "@/features/lab";
import type { ObservatoryMode } from "@/lib/observatory-mode";

afterEach(cleanup);

/** Mirrors the shell: it owns the intent; the app only asks to change it. */
function Harness({
  mode,
  initial = null,
  onOpenProject,
}: {
  mode: ObservatoryMode;
  initial?: AppIntent | null;
  onOpenProject?: Parameters<typeof LabApp>[0]["onOpenProject"];
}) {
  const [intent, setIntent] = useState<AppIntent | null>(initial);
  return (
    <LabApp
      mode={mode}
      intent={intent}
      navigate={(next) => setIntent(next)}
      onOpenProject={onOpenProject}
    />
  );
}

const card = (id: string) =>
  document.querySelector(`[data-lab-card="${id}"]`) as HTMLElement;
const lane = (id: string) =>
  document.querySelector(`[data-lab-lane="${id}"]`) as HTMLElement;
const focusPanel = () =>
  document.querySelector("[data-lab-focus]") as HTMLElement | null;

describe("LabApp", () => {
  it("shows DevLens under In progress, labelled with its registry status", () => {
    render(<Harness mode="recruiter" />);
    const devlens = within(lane("in-progress")).getByRole("button", {
      name: /devlens/i,
    });
    expect(devlens.textContent).toContain("In progress");
    expect(devlens.textContent).toContain("Registry status: Active");
  });

  it("states that AquaVeda v2 succeeds v1, and that v1 is deferred", () => {
    render(<Harness mode="recruiter" />);
    const v2 = card("aquaveda-v2");
    expect(v2.textContent).toContain("Successor to AquaVeda v1");
    expect(v2.textContent).toContain("Deferred");
    // v1 is on hiatus, so it sits in the Deferred lane.
    expect(
      card("aquaveda-v1")
        .closest("[data-lab-lane]")
        ?.getAttribute("data-lab-lane"),
    ).toBe("deferred");
  });

  it("keeps planned work in its own lane, marked Planned", () => {
    render(<Harness mode="recruiter" />);
    expect(within(lane("planned")).getByText("Planned", { selector: "span" }));
    expect(
      card("good-finds")
        .closest("[data-lab-lane]")
        ?.getAttribute("data-lab-lane"),
    ).toBe("planned");
    expect(
      lane("in-progress").querySelector('[data-lab-card="good-finds"]'),
    ).toBeNull();
  });

  it("shows an empty Experimental lane with a reason, in Explorer", () => {
    render(<Harness mode="explorer" />);
    expect(
      document.querySelector('[data-lab-lane-empty="experimental"]')
        ?.textContent,
    ).toContain(
      "No unfinished project in the registry is classified as experimental.",
    );
    expect(
      document.querySelector('[data-lab-lane-empty="deferred"]'),
    ).toBeNull();
  });

  it("omits empty lanes in Recruiter", () => {
    render(<Harness mode="recruiter" />);
    expect(lane("experimental")).toBeNull();
    expect(lane("deferred")).not.toBeNull();
  });

  it("adds depth by mode without adding or removing work", () => {
    const { unmount } = render(<Harness mode="recruiter" />);
    const idsFor = () =>
      [...document.querySelectorAll("[data-lab-card]")]
        .map((n) => n.getAttribute("data-lab-card"))
        .sort();
    const recruiterIds = idsFor();
    expect(document.querySelector("[data-lab-anatomy]")).toBeNull();
    unmount();

    render(<Harness mode="engineer" />);
    expect(idsFor()).toEqual(recruiterIds);
    expect(card("devlens").textContent).toContain("devlens · ACTIVE · LIBRARY");
    expect(card("devlens").textContent).toContain("Constraints: none recorded");
    expect(document.querySelector("[data-lab-rule]")?.textContent).toContain(
      "status = ACTIVE",
    );
  });

  it("never shows a percentage or progress figure", () => {
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      render(<Harness mode={mode} />);
      expect(document.body.textContent).not.toMatch(/\d\s*%/);
      cleanup();
    }
  });
});

describe("LabApp focus", () => {
  it("opens a project's panel with lineage and moves focus into it", async () => {
    const user = userEvent.setup();
    render(<Harness mode="explorer" />);

    await user.click(card("aquaveda-v2"));
    expect(focusPanel()?.getAttribute("data-lab-focus")).toBe("aquaveda-v2");
    expect(document.activeElement?.id).toBe("lab-focus-title");
    expect(
      [...focusPanel()!.querySelectorAll("ol > li")].map((li) =>
        li.textContent?.trim(),
      ),
    ).toEqual([
      "AquaVeda v0 · Archived",
      "AquaVeda v1 · Deferred",
      "AquaVeda v2 · In progress",
    ]);
  });

  it("follows the lineage to a non-Lab version and explains why it is outside the lanes", async () => {
    const user = userEvent.setup();
    render(<Harness mode="explorer" />);

    await user.click(card("aquaveda-v2"));
    await user.click(
      focusPanel()!.querySelector('[data-lab-lineage="aquaveda-v0"]')!,
    );
    expect(focusPanel()?.getAttribute("data-lab-focus")).toBe("aquaveda-v0");
    expect(
      focusPanel()!.querySelector("[data-lab-outside]")?.textContent,
    ).toContain("Not Lab work");
  });

  it("returns focus to the originating card when focus is cleared", async () => {
    const user = userEvent.setup();
    render(<Harness mode="explorer" />);

    await user.click(card("devlens"));
    await user.click(screen.getByRole("button", { name: /clear focus/i }));
    expect(focusPanel()).toBeNull();
    expect(document.activeElement).toBe(card("devlens"));
  });

  it("returns to the originating card even after following lineage", async () => {
    const user = userEvent.setup();
    render(<Harness mode="explorer" />);

    await user.click(card("aquaveda-v2"));
    await user.click(
      focusPanel()!.querySelector('[data-lab-lineage="aquaveda-v1"]')!,
    );
    await user.click(screen.getByRole("button", { name: /clear focus/i }));
    expect(document.activeElement).toBe(card("aquaveda-v2"));
  });

  it("falls back to the heading when the originating card is not listed", async () => {
    const user = userEvent.setup();
    // Opened from a link (no card clicked) on a project the Lab does not list.
    render(
      <Harness
        mode="explorer"
        initial={{ target: { kind: "project", id: "cybershield" } }}
      />,
    );
    expect(focusPanel()?.getAttribute("data-lab-focus")).toBe("cybershield");
    expect(document.activeElement).toBe(document.body); // no focus stolen on mount

    await user.click(screen.getByRole("button", { name: /clear focus/i }));
    expect(document.activeElement?.tagName).toBe("H2");
  });

  it("shows the shared not-found notice for an unknown project", () => {
    render(
      <Harness
        mode="recruiter"
        initial={{ target: { kind: "project", id: "nope" } }}
      />,
    );
    expect(screen.getByRole("status").textContent).toBe(
      "This project is not in the registry.",
    );
  });

  it("offers Open project only when the host provides a handler", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Harness mode="explorer" />);
    await user.click(card("devlens"));
    expect(screen.queryByRole("button", { name: /open project/i })).toBeNull();
    unmount();

    const onOpenProject = vi.fn();
    render(<Harness mode="explorer" onOpenProject={onOpenProject} />);
    await user.click(card("devlens"));
    await user.click(screen.getByRole("button", { name: /open project/i }));
    expect(onOpenProject).toHaveBeenCalledWith({
      kind: "project",
      id: "devlens",
    });
  });
});
