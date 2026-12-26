// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getProjects } from "@/data/registry/store";
import { makeSources, project } from "@/features/projects/fixtures";
import { ProjectVisualizationView } from "@/features/projects/project-visualization";
import { registrySources } from "@/features/projects/sources";
import type { VisualizationLens } from "@/features/projects/depth";
import {
  applyLens,
  buildVisualizationGraph,
} from "@/features/projects/visualization";
import type { ObservatoryMode } from "@/state/use-observatory-store";

afterEach(cleanup);

const visualizationOf = (id: string, lens: VisualizationLens) =>
  applyLens(
    buildVisualizationGraph(
      getProjects().find((item) => item.id === id)!,
      registrySources,
    ),
    lens,
  );

function show(
  id: string,
  lens: VisualizationLens = "constellation",
  mode: ObservatoryMode = "explorer",
  onSelectProject?: (projectId: string) => void,
) {
  render(
    <ProjectVisualizationView
      visualization={visualizationOf(id, lens)}
      mode={mode}
      onSelectProject={onSelectProject}
    />,
  );
  return document.querySelector("figure")!;
}

const rail = (figure: HTMLElement) =>
  within(figure).queryByRole("list", { name: "Version lineage" });

describe("the version rail is the only connection", () => {
  it("runs earlier version → this record → later version, marking this one", () => {
    const figure = show("aquaveda-v1");

    const stops = within(rail(figure)!).getAllByRole("listitem", {
      hidden: false,
    });
    expect(stops.map((li) => li.textContent)).toEqual([
      "v0Earlier version",
      "v1This record",
      "v2Later version",
    ]);
    expect(stops[1].getAttribute("aria-current")).toBe("true");
    expect(stops[0].getAttribute("aria-current")).toBeNull();
  });

  it("draws one line between each pair of stops, and nothing else", () => {
    const figure = show("aquaveda-v1");

    // Two lines for three stops. Hidden from assistive technology: they carry
    // no information a screen reader needs.
    expect(figure.querySelectorAll("li[aria-hidden='true']")).toHaveLength(2);
    expect(figure.querySelector("svg, line, path, polyline")).toBeNull();
  });

  it("has one stop and one line at either end of a version chain", () => {
    const first = show("aquaveda-v0");
    expect(
      within(rail(first)!)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["v0This record", "v1Later version"]);
    expect(first.querySelectorAll("li[aria-hidden='true']")).toHaveLength(1);
    cleanup();

    const last = show("aquaveda-v2");
    expect(
      within(rail(last)!)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["v1Earlier version", "v2This record"]);
    expect(last.querySelectorAll("li[aria-hidden='true']")).toHaveLength(1);
  });

  it("is absent for a project with no versions, and then nothing connects at all", () => {
    const figure = show("cybershield");

    expect(rail(figure)).toBeNull();
    expect(within(figure).queryByText("Version history")).toBeNull();
    expect(figure.querySelector("li[aria-hidden='true']")).toBeNull();
    expect(figure.querySelector("svg")).toBeNull();
  });
});

// jsdom does not run CSS, so these pin the contract that keeps the rail inside
// a narrow window: it answers to the room it has, never to the screen's width.
describe("the version rail fits the window it is in", () => {
  const CONTAINER = "[@container(min-width:32rem)]:";

  it("is its own container, so a window dragged narrow on a wide screen is as tight as a phone", () => {
    const figure = show("aquaveda-v1");
    const wrapper = rail(figure)!.parentElement as HTMLElement;

    expect(wrapper.className).toContain("[container-type:inline-size]");
    expect(wrapper.textContent).toContain("Version history");
  });

  it("switches to the horizontal layout by container width, never by viewport", () => {
    const figure = show("aquaveda-v1");
    const list = rail(figure) as HTMLElement;

    expect(list.className).toContain(`${CONTAINER}flex-row`);
    // Any of the screen's breakpoints inside the rail would lay a narrow
    // window out as if it were a desktop: the 87px overflow this fixes.
    const classes = [list, ...list.querySelectorAll("*")]
      .map((element) => element.getAttribute("class") ?? "")
      .join(" ");
    expect(classes).not.toMatch(/(^|\s)(sm|md|lg|xl|2xl):/);
    expect(classes).toContain(`${CONTAINER}text-center`);
  });

  it("stacks stops and lines vertically below that width, in every mode", () => {
    for (const lens of [
      "summary",
      "constellation",
      "structure",
    ] as VisualizationLens[]) {
      cleanup();
      const figure = show("aquaveda-v1", lens);
      const list = rail(figure) as HTMLElement;

      // The base (narrow) layout is a column; the row only exists inside the
      // container query.
      expect(list.className).toMatch(/(^|\s)flex-col(\s|$)/);
      expect(list.className).not.toMatch(/(^|\s)flex-row(\s|$)/);
    }
  });

  it("applies the same rule to the lines between stops", () => {
    const figure = show("aquaveda-v1");
    const lines = [
      ...rail(figure)!.querySelectorAll(
        'li[aria-hidden="true"], [aria-hidden="true"]',
      ),
    ].filter((element) => element.className.includes("bg-white/25"));

    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line.className).toContain(`${CONTAINER}h-px`);
      expect(line.className).not.toMatch(/(^|\s)sm:/);
    }
  });
});

describe("neighbouring versions", () => {
  it("open that record when a handler is given", async () => {
    const onSelectProject = vi.fn();
    const figure = show(
      "aquaveda-v1",
      "constellation",
      "explorer",
      onSelectProject,
    );

    await userEvent.click(
      within(figure).getByRole("button", {
        name: "Open v0, the earlier version",
      }),
    );
    await userEvent.click(
      within(figure).getByRole("button", {
        name: "Open v2, the later version",
      }),
    );

    expect(onSelectProject.mock.calls).toEqual([
      ["aquaveda-v0"],
      ["aquaveda-v2"],
    ]);
  });

  it("are reachable and operable by keyboard, and this record is not a link", async () => {
    const onSelectProject = vi.fn();
    const figure = show(
      "aquaveda-v1",
      "constellation",
      "explorer",
      onSelectProject,
    );

    expect(within(figure).getAllByRole("button")).toHaveLength(2);
    await userEvent.tab();
    expect(document.activeElement).toBe(
      within(figure).getByRole("button", { name: /earlier version/ }),
    );
    await userEvent.keyboard("{Enter}");
    expect(onSelectProject).toHaveBeenCalledWith("aquaveda-v0");
  });

  it("are plain text without a handler, never dead buttons", () => {
    const figure = show("aquaveda-v1");

    expect(within(figure).queryByRole("button")).toBeNull();
    expect(within(figure).getByText("v0")).toBeTruthy();
  });
});

describe("the facts", () => {
  it("are grouped by kind and name only what the registry has", () => {
    const withBoth = show("cybershield");
    expect(within(withBoth).getByText("Where it runs")).toBeTruthy();
    expect(within(withBoth).getByText("Vercel")).toBeTruthy();
    expect(within(withBoth).getByText("Where it lives")).toBeTruthy();
    expect(
      within(withBoth).getByRole("list", { name: "Technologies" }),
    ).toBeTruthy();
    cleanup();

    const noDeployment = show("aquaveda-v1");
    expect(within(noDeployment).queryByText("Where it runs")).toBeNull();
    expect(within(noDeployment).getByText("Where it lives")).toBeTruthy();
  });

  it("show technologies as an unordered set, with the summary's overflow counted", () => {
    const figure = show("cybershield", "summary", "recruiter");
    const chips = within(
      within(figure).getByRole("list", { name: "Technologies" }),
    ).getAllByRole("listitem");

    const more = chips.find((chip) =>
      /^\+\d+ more$/.test(chip.textContent ?? ""),
    );
    expect(more).toBeTruthy();
    const shown = chips.length - 1;
    expect(shown + Number(more!.textContent!.match(/\d+/)![0])).toBe(7);
  });

  it("show registry identifiers only in the structure lens", () => {
    const explorer = show("cybershield", "constellation", "explorer");
    expect(explorer.textContent).not.toMatch(
      /technology:|deployment$|repository$/m,
    );
    cleanup();

    const engineer = show("cybershield", "structure", "engineer");
    expect(engineer.textContent).toContain("technology:React");
    expect(engineer.textContent).toContain("repository");
    expect(engineer.textContent).toContain("deployment");
  });

  it("carry the lens's own caption, in the registry's vocabulary", () => {
    expect(
      within(show("cybershield", "constellation")).getByText(
        "What the registry records",
      ),
    ).toBeTruthy();
    cleanup();
    expect(
      within(show("cybershield", "structure", "engineer")).getByText(
        "Recorded structure",
      ),
    ).toBeTruthy();
  });
});

describe("technology chips with identifiers", () => {
  // jsdom has no layout, so this pins the classes that let a chip shrink and
  // wrap inside its grid cell (a 231px chip once overflowed a 208px cell).
  it("can shrink and wrap their identifier in the structure lens", () => {
    const figure = show("aquaveda-v1", "structure", "engineer");
    const chips = within(
      within(figure).getByRole("list", { name: "Technologies" }),
    ).getAllByRole("listitem");

    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) {
      expect(chip.className).toContain("min-w-0");
      expect(chip.className).not.toContain("rounded-full");
      const identifier = chip.querySelector("span.font-mono");
      expect(identifier?.className).toContain("break-all");
    }
  });

  it("stay pills without identifiers in the other lenses", () => {
    const figure = show("aquaveda-v1", "constellation", "explorer");
    const chips = within(
      within(figure).getByRole("list", { name: "Technologies" }),
    ).getAllByRole("listitem");

    for (const chip of chips) {
      expect(chip.className).toContain("rounded-full");
      expect(chip.querySelector("span.font-mono")).toBeNull();
    }
  });
});

describe("when the registry records nothing", () => {
  it("says so, instead of drawing an empty figure", () => {
    const bare = project({ id: "bare", name: "Bare" });
    const visualization = applyLens(
      buildVisualizationGraph(bare, makeSources({ projects: [bare] })),
      "constellation",
    );

    render(
      <ProjectVisualizationView
        visualization={visualization}
        mode="explorer"
      />,
    );

    const figure = document.querySelector("figure")!;
    expect(figure.getAttribute("data-empty")).toBe("true");
    expect(
      within(figure).getByText(
        /No deployment, repository, technology or version is recorded for\s+Bare\./,
      ),
    ).toBeTruthy();
    expect(within(figure).queryByRole("list")).toBeNull();
  });
});

describe("accessibility", () => {
  it("is a figure named by its caption", () => {
    const figure = show("cybershield");

    expect(
      screen.getByRole("figure", { name: "What the registry records" }),
    ).toBe(figure);
  });

  it.each(["summary", "constellation", "structure"] as const)(
    "has no hidden text twin in the %s lens",
    (lens) => {
      const figure = show("aquaveda-v1", lens, "engineer");
      expect(figure.querySelector(".sr-only")).toBeNull();
    },
  );
});
