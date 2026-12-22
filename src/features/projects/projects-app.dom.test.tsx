// @vitest-environment jsdom
import React, { useState } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getProjects } from "@/data/registry/store";
import {
  makeSources,
  populatedSources,
  project,
} from "@/features/projects/fixtures";
import { ProjectView } from "@/features/projects/project-view";
import { ProjectsApp } from "@/features/projects/projects-app";
import { buildProjectView } from "@/features/projects/view-model";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

const setMode = (mode: ObservatoryMode | null) =>
  act(() => useObservatoryStore.setState({ mode }));

// Recruiter and Explorer each have their own detail composition
// (recruiter-composition.dom.test.tsx, explorer-project-detail.dom.test.tsx);
// only Engineer renders the shared layered detail. Tests below start in
// Explorer and say so when they need the layered detail.
beforeEach(() => setMode("explorer"));
afterEach(() => {
  cleanup();
  setMode(null);
});

const layerEl = (id: string) =>
  document.querySelector(`[data-layer="${id}"]`) as HTMLElement | null;

describe("Projects App: opening chain", () => {
  it("reads entry question → thesis → identity → visualization → layers", () => {
    // The locked chain belongs to the shared layered detail: Engineer's.
    setMode("engineer");
    render(<ProjectsApp projectId="cybershield" />);

    const nodes = [
      screen.getByRole("heading", {
        level: 2,
        name: "Why should I trust this conclusion?",
      }),
      screen.getByText("Trust decisions should be explainable."),
      screen.getByText("Evidence Aggregation"),
      document.querySelector("figure[data-lens]")!,
      layerEl("architecture")!,
    ];

    for (let i = 0; i < nodes.length - 1; i += 1) {
      expect(
        nodes[i].compareDocumentPosition(nodes[i + 1]) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        `step ${i} should precede step ${i + 1}`,
      ).toBeTruthy();
    }
  });

  it("falls back to the project name when no entry question is recorded", () => {
    const bare = project({ id: "bare", name: "Bare Project" });
    const model = buildProjectView(
      bare,
      "recruiter",
      makeSources({ projects: [bare] }),
    );

    render(<ProjectView model={model} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Bare Project" }),
    ).toBeTruthy();
    expect(screen.queryByText("Thesis")).toBeNull();
  });

  it("shows no placeholder for capability when none is recorded", () => {
    render(<ProjectsApp projectId="halotask" />);

    expect(screen.queryByText(/capability/i)).toBeNull();
  });
});

describe("Projects App: every project through the same renderer", () => {
  it.each(getProjects().map((item) => [item.id]))(
    "%s renders in all three modes",
    (id) => {
      for (const mode of ["recruiter", "explorer", "engineer"] as const) {
        setMode(mode);
        const { unmount } = render(<ProjectsApp projectId={id} />);

        const article = document.querySelector("article")!;
        expect(article.getAttribute("data-project")).toBe(id);
        expect(article.getAttribute("data-mode")).toBe(mode);
        expect(screen.getByRole("heading", { level: 2 })).toBeTruthy();
        // Recruiter has its own composition; the others share the layers.
        if (mode === "recruiter") {
          expect(article.getAttribute("data-composition")).toBe("recruiter");
          expect(layerEl("evidence")).toBeNull();
        } else {
          expect(layerEl("evidence")).not.toBeNull();
        }

        unmount();
      }
    },
  );

  it("defaults to the bounded Recruiter depth when no mode is selected", () => {
    setMode(null);
    render(<ProjectsApp projectId="devlens" />);

    expect(document.querySelector("article")!.getAttribute("data-mode")).toBe(
      "recruiter",
    );
  });
});

describe("Projects App: mode lens and anatomy", () => {
  it.each([
    ["explorer", "constellation"],
    ["engineer", "structure"],
  ] as const)("%s uses the %s lens over the same project", (mode, lens) => {
    setMode(mode);
    render(<ProjectsApp projectId="cybershield" />);

    expect(
      document.querySelector("figure[data-lens]")!.getAttribute("data-lens"),
    ).toBe(lens);
  });

  it("shows registry anatomy only to the Engineer", () => {
    setMode("explorer");
    const { unmount } = render(<ProjectsApp projectId="cybershield" />);
    expect(screen.queryByText("Registry id")).toBeNull();
    unmount();

    setMode("engineer");
    render(<ProjectsApp projectId="cybershield" />);
    expect(screen.getByText("Registry id")).toBeTruthy();
  });

  it("re-renders at the new depth when the mode changes", () => {
    render(<ProjectsApp projectId="cybershield" />);
    expect(
      document.querySelector("figure[data-lens]")!.getAttribute("data-lens"),
    ).toBe("constellation");

    setMode("engineer");

    expect(
      document.querySelector("figure[data-lens]")!.getAttribute("data-lens"),
    ).toBe("structure");
  });

  it("gives assistive technology the real text, not a hidden duplicate of a drawing", () => {
    render(<ProjectsApp projectId="cybershield" />);
    const figure = document.querySelector<HTMLElement>("figure[data-lens]")!;

    // Nothing is drawn, so nothing needs a text twin.
    expect(figure.querySelector("svg")).toBeNull();
    expect(figure.querySelector(".sr-only")).toBeNull();
    expect(figure.querySelector('[aria-hidden="true"]')).toBeNull();
    // The figure is named by its caption, and its facts are plain text.
    const caption = figure.querySelector("figcaption")!;
    expect(figure.getAttribute("aria-labelledby")).toBe(caption.id);
    expect(
      within(figure).getByRole("list", { name: "Technologies" }),
    ).toBeTruthy();
    expect(within(figure).getAllByRole("listitem").length).toBeGreaterThan(0);
  });
});

describe("Projects App: visualization identifiers", () => {
  it("shows the Engineer the registry identifiers, in the open", () => {
    setMode("engineer");
    render(<ProjectsApp projectId="mystify" />);
    const figure = document.querySelector("figure[data-lens]")!;

    expect(figure.textContent).toContain("technology:Framer Motion");
    expect(figure.textContent).toContain("repository");
    expect(figure.querySelector(".sr-only")).toBeNull();
  });

  it("keeps identifiers out of Explorer's figure", () => {
    setMode("explorer");
    render(<ProjectsApp projectId="mystify" />);
    const figure = document.querySelector("figure[data-lens]")!;

    expect(figure.textContent).toContain("Framer Motion");
    expect(figure.textContent).not.toContain("technology:");
    expect(figure.textContent).not.toMatch(/\brepository\b/);
  });

  it("lets long values wrap instead of clipping them", () => {
    setMode("explorer");
    render(<ProjectsApp projectId="cybershield" />);
    const figure = document.querySelector("figure[data-lens]")!;

    // The deployment line carries a full URL: it must break, not overflow.
    const url = [...figure.querySelectorAll("dd")].find((dd) =>
      dd.textContent?.includes("https://"),
    )!;
    expect(url.className).toContain("break-words");
  });
});

describe("Projects App: layers", () => {
  it("opens the decisions first and keeps the rest collapsed", () => {
    // Layers are the shared layered detail: Engineer's.
    setMode("engineer");
    render(<ProjectsApp projectId="cybershield" />);
    const expanded = (id: string) =>
      layerEl(id)!.querySelector("button")?.getAttribute("aria-expanded");

    expect(expanded("decisions")).toBe("true");
    expect(expanded("architecture")).toBe("false");
    expect(expanded("evidence")).toBe("false");
  });

  it("leads Engineer's detail with the project's investigation, only where one exists", () => {
    setMode("engineer");
    const { unmount } = render(<ProjectsApp projectId="cybershield" />);
    const card = document.querySelector("[data-investigation]")!;
    expect(card.textContent).toContain(
      "A score that knows what it doesn't know",
    );
    expect(card.textContent).toMatch(
      /6 steps · 4 modeled cases · 5 stated limits/,
    );
    // It comes before the layers.
    expect(
      card.compareDocumentPosition(layerEl("decisions")!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    unmount();

    const stock = render(<ProjectsApp projectId="stocksphere" />);
    expect(
      document.querySelector("[data-investigation]")?.textContent,
    ).toContain("Two shops, one stock transfer");
    stock.unmount();
    render(<ProjectsApp projectId="devlens" />);
    expect(document.querySelector("[data-investigation]")).toBeNull();
  });

  it("opens the Engine Room from the investigation card", async () => {
    setMode("engineer");
    const onInspect = vi.fn();
    render(<ProjectsApp projectId="halotask" onInspect={onInspect} />);
    await userEvent
      .setup()
      .click(
        screen.getByRole("button", { name: /Read .* in the Engine Room/ }),
      );
    expect(onInspect).toHaveBeenCalledWith("halotask");
  });

  it("toggles a layer with the keyboard and keeps aria-controls valid", async () => {
    const user = userEvent.setup();
    render(<ProjectsApp projectId="cybershield" />);
    const button = layerEl("evidence")!.querySelector("button")!;
    const target = () =>
      document.getElementById(button.getAttribute("aria-controls")!);

    expect(target()?.hidden).toBe(true);

    button.focus();
    await user.keyboard("{Enter}");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(target()?.hidden).toBe(false);

    await user.keyboard(" ");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(target()).not.toBeNull();
    expect(target()?.hidden).toBe(true);
  });

  it("states empty layers plainly, with nothing to expand", () => {
    render(<ProjectsApp projectId="halotask" />);

    for (const id of ["decisions", "constraints"]) {
      const section = layerEl(id)!;
      expect(section.querySelector("button")).toBeNull();
      expect(section.textContent).toMatch(
        /have been recorded for this project yet\./,
      );
    }
  });

  it("reports a missing deployment and missing observations in Evidence", async () => {
    const user = userEvent.setup();
    render(<ProjectsApp projectId="aquaveda-v1" />);
    await user.click(layerEl("evidence")!.querySelector("button")!);

    expect(
      within(layerEl("evidence")!).getByText("No deployment recorded."),
    ).toBeTruthy();
    expect(
      within(layerEl("evidence")!).getByText("No observations recorded."),
    ).toBeTruthy();
  });
});

describe("Projects App: depth with recorded evidence", () => {
  const render_ = (mode: ObservatoryMode) =>
    render(
      <ProjectView
        model={buildProjectView(project(), mode, populatedSources())}
      />,
    );

  it("Recruiter is bounded: capped decisions, no rationale, no observation records", async () => {
    const user = userEvent.setup();
    render_("recruiter");
    await user.click(
      screen.getByRole("button", { name: /More evidence and decisions/ }),
    );

    expect(
      screen
        .getByRole("heading", { name: "Decisions that shaped it" })
        .nextElementSibling!.querySelectorAll("li"),
    ).toHaveLength(3);
    expect(screen.getByText("+2 more in Engineer mode")).toBeTruthy();
    expect(screen.queryByText(/Rationale for decision/)).toBeNull();
    expect(document.querySelectorAll("[data-observation]")).toHaveLength(0);
  });

  it("Explorer shows rationale and every record, but no identifiers", () => {
    render_("explorer");

    expect(document.querySelectorAll("[data-decision]")).toHaveLength(5);
    expect(screen.getByText(/Rationale for decision 1\./)).toBeTruthy();
    expect(document.querySelectorAll("[data-observation]")).toHaveLength(3);
    expect(document.body.textContent).not.toContain("atlas:tradeoff");
    expect(document.body.textContent).not.toContain("audit-engine");
  });

  it("Engineer sees identifiers and provenance", () => {
    render_("engineer");

    expect(screen.getByText("atlas:tradeoff-1")).toBeTruthy();
    expect(screen.getAllByText(/engine audit-engine/).length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText(/ci · system audit/).length).toBeGreaterThan(0);
  });

  it("describes each exchange in plain words", () => {
    render_("explorer");

    expect(
      screen.getAllByText("Gained reliability · Gave up performance").length,
    ).toBe(5);
  });
});

describe("Projects App: evolution", () => {
  it("shows the chain for AquaVeda and navigates by callback", async () => {
    const user = userEvent.setup();
    const onSelectProject = vi.fn();
    render(
      <ProjectsApp projectId="aquaveda-v1" onSelectProject={onSelectProject} />,
    );
    const evolution = layerEl("evolution")!;

    expect(evolution.querySelectorAll("[data-evolution-node]")).toHaveLength(3);
    expect(
      evolution
        .querySelector('[aria-current="step"]')!
        .getAttribute("data-evolution-node"),
    ).toBe("aquaveda-v1");
    expect(
      within(evolution).queryByRole("button", { name: "View AquaVeda v1" }),
    ).toBeNull();

    await user.click(evolution.querySelector("button")!); // opens the layer
    await user.click(
      within(evolution).getByRole("button", { name: "View AquaVeda v0" }),
    );

    expect(onSelectProject).toHaveBeenCalledWith("aquaveda-v0");
  });

  it("moves between versions in place when the shell updates the selection", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [id, setId] = useState("aquaveda-v0");
      return <ProjectsApp projectId={id} onSelectProject={setId} />;
    }
    render(<Harness />);
    expect(
      document.querySelector("article")!.getAttribute("data-project"),
    ).toBe("aquaveda-v0");

    await user.click(layerEl("evolution")!.querySelector("button")!);
    await user.click(screen.getByRole("button", { name: "View AquaVeda v2" }));

    expect(
      document.querySelector("article")!.getAttribute("data-project"),
    ).toBe("aquaveda-v2");
  });

  it("has no evolution layer for projects that did not evolve", () => {
    render(<ProjectsApp projectId="cybershield" />);

    expect(layerEl("evolution")).toBeNull();
  });
});

describe("Projects App: unavailable states", () => {
  it("shows the project index when no project is selected", () => {
    setMode("recruiter");
    render(<ProjectsApp projectId={null} />);

    expect(document.querySelector('[data-view="index"]')).not.toBeNull();
    expect(screen.getByRole("region", { name: "Project index" })).toBeTruthy();
  });

  it("says so when the project is not in the registry", () => {
    render(<ProjectsApp projectId="does-not-exist" />);

    expect(
      screen.getByText("This project is not in the registry."),
    ).toBeTruthy();
  });
});

describe("Projects App: link safety", () => {
  it("never renders a non-web URL as a link", async () => {
    const user = userEvent.setup();
    const risky = project({
      deployment: {
        platform: "VERCEL",
        environment: "PRODUCTION",
        url: "javascript:alert(1)",
      },
      links: [{ type: "DEMO", url: "javascript:alert(2)", label: "Bad" }],
    });
    render(
      <ProjectView
        model={buildProjectView(
          risky,
          "explorer",
          makeSources({ projects: [risky] }),
        )}
      />,
    );
    await user.click(layerEl("evidence")!.querySelector("button")!);

    expect(document.querySelector('a[href^="javascript:"]')).toBeNull();
    for (const anchor of document.querySelectorAll("a")) {
      expect(anchor.getAttribute("rel")).toContain("noopener");
    }
  });
});

describe("Projects App: actions", () => {
  it("omits an action whose handler the shell did not provide", () => {
    render(<ProjectsApp projectId="halotask" />);
    expect(screen.queryByRole("button", { name: "Open project" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Engineer|investigation/ }),
    ).toBeNull();
    // Plain links need no handler.
    expect(screen.getByRole("link", { name: /Open in new tab/ })).toBeTruthy();
  });

  it("hands the project's ID to launch and inspect, and words inspect by mode", async () => {
    const user = userEvent.setup();
    const onLaunchLive = vi.fn();
    const onInspect = vi.fn();
    render(
      <ProjectsApp
        projectId="halotask"
        onLaunchLive={onLaunchLive}
        onInspect={onInspect}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Open project" }));
    await user.click(
      screen.getByRole("button", { name: "Inspect in Engineer mode" }),
    );
    expect(onLaunchLive).toHaveBeenCalledWith("halotask");
    expect(onInspect).toHaveBeenCalledWith("halotask");

    setMode("engineer");
    expect(
      screen.getByRole("button", { name: "Open investigation" }),
    ).toBeTruthy();
  });

  it("offers a way back to where the visitor came from", async () => {
    const user = userEvent.setup();
    const onReturn = vi.fn();
    render(
      <ProjectsApp
        projectId="halotask"
        origin={{ label: "Engine Room", onReturn }}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: "← Back to Engine Room" }),
    );
    expect(onReturn).toHaveBeenCalledOnce();
  });
});

/** Mirrors the shell: it owns the selection, the app only reports requests. */
function ShellHarness() {
  const [id, setId] = React.useState<string | null>(null);
  return (
    <ProjectsApp
      projectId={id}
      onSelectProject={setId}
      onShowIndex={() => setId(null)}
    />
  );
}

describe("Projects App: showcase", () => {
  const showcase = () =>
    screen.queryByRole("region", { name: "Projects showcase" });
  const index = () => document.querySelector('[data-view="index"]');

  it("opens Explorer on the Showcase, with the index one click away and back", async () => {
    const user = userEvent.setup();
    setMode("explorer");
    render(<ProjectsApp projectId={null} />);

    expect(showcase()).not.toBeNull();
    expect(index()).toBeNull();

    await user.click(
      screen.getAllByRole("button", { name: "Browse all projects" })[0],
    );
    expect(showcase()).toBeNull();
    expect(index()).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Back to showcase" }));
    expect(showcase()).not.toBeNull();
  });

  it("opens Recruiter on the index, and shows the Showcase only on request", async () => {
    const user = userEvent.setup();
    setMode("recruiter");
    render(<ProjectsApp projectId={null} />);

    expect(index()).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Immersive" }));
    expect(showcase()!.getAttribute("data-tone")).toBe("amber");

    await user.click(screen.getByRole("button", { name: "Exit immersive" }));
    expect(index()).not.toBeNull();
  });

  it("gives Engineer the index alone", () => {
    setMode("engineer");
    render(<ProjectsApp projectId={null} />);

    expect(index()).not.toBeNull();
    expect(showcase()).toBeNull();
    expect(screen.queryByRole("button", { name: "Immersive" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Back to showcase" }),
    ).toBeNull();
  });

  it("resets to each mode's own opening view when the mode changes", async () => {
    const user = userEvent.setup();
    setMode("recruiter");
    render(<ProjectsApp projectId={null} />);
    await user.click(screen.getByRole("button", { name: "Immersive" }));
    expect(showcase()).not.toBeNull();

    setMode("explorer");
    expect(showcase()!.getAttribute("data-tone")).toBe("violet");
    setMode("engineer");
    expect(showcase()).toBeNull();
    expect(index()).not.toBeNull();
    setMode("recruiter");
    expect(showcase()).toBeNull();
  });

  it("opens a project's detail from the Showcase, and returns to where it was", async () => {
    const user = userEvent.setup();
    setMode("explorer");
    render(<ShellHarness />);

    await user.click(
      screen.getAllByRole("button", { name: /View details/ })[0],
    );
    expect(
      document
        .querySelector("article[data-project]")!
        .getAttribute("data-project"),
    ).toBe("aquaveda-v2");
    await user.click(screen.getByRole("button", { name: "← All projects" }));
    expect(showcase()).not.toBeNull();
  });
});
