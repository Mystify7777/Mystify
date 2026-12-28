// @vitest-environment jsdom
import React, { useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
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

const entry = (id: string) =>
  document.querySelector(`[data-project-entry="${id}"]`) as HTMLElement;

/**
 * Renders the Projects window and gets to the index. Explorer opens on the
 * Showcase, with the index one click away; the other modes open on the index.
 */
const renderIndex = (
  node: React.ReactElement = <ProjectsApp projectId={null} />,
) => {
  const result = render(node);
  if (useObservatoryStore.getState().mode === "explorer") {
    fireEvent.click(
      screen.getAllByRole("button", { name: "Browse all projects" })[0],
    );
  }
  return result;
};

/** Mirrors the shell: it owns the selection, the app only reports requests. */
function Harness({ initial = null }: { initial?: string | null }) {
  const [id, setId] = useState<string | null>(initial);
  return (
    <ProjectsApp
      projectId={id}
      onSelectProject={setId}
      onShowIndex={() => setId(null)}
    />
  );
}

describe("project index", () => {
  it("lists every registry project and nothing else", () => {
    renderIndex();
    const ids = [...document.querySelectorAll("[data-project-entry]")].map(
      (node) => node.getAttribute("data-project-entry"),
    );

    expect(ids.sort()).toEqual(
      [
        "aquaveda-v0",
        "aquaveda-v1",
        "aquaveda-v2",
        "cybershield",
        "devlens",
        "halotask",
        "mystify",
        "shopstock",
        "stocksphere",
        "sweety",
        "good-finds",
        "word-wizards",
      ].sort(),
    );
    expect(screen.getByText("12 projects")).toBeTruthy();
    expect(document.querySelector("img[src^='/projects/']")).toBeNull();
  });

  it("groups projects under the tiers represented in the registry", () => {
    setMode("explorer");
    renderIndex();

    expect(
      screen
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Flagship3", "Evolution3", "Active development4"]);
    expect(screen.getByText("12 projects")).toBeTruthy();
  });

  it("keeps exactly three projects under Flagship, including StockSphere", () => {
    setMode("explorer");
    renderIndex();
    const tier = (name: string) =>
      document.querySelector(`[data-tier="${name}"]`)!;

    expect(
      tier("flagship").querySelectorAll("[data-project-entry]"),
    ).toHaveLength(3);
    expect(
      [...tier("flagship").querySelectorAll("[data-project-entry]")].map(
        (node) => node.getAttribute("data-project-entry"),
      ),
    ).toEqual(["cybershield", "halotask", "stocksphere"]);
    expect(
      document
        .querySelector('[data-project-entry="mystify"]')
        ?.getAttribute("data-project-entry"),
    ).toBe("mystify");
  });

  it("uses the entry question and engineering identity as the scan signals", () => {
    setMode("explorer");
    renderIndex();
    const cyber = within(entry("cybershield"));

    expect(cyber.getByText("Why should I trust this conclusion?")).toBeTruthy();
    expect(cyber.getByText("Evidence Aggregation")).toBeTruthy();
  });

  const describedBy = (button: HTMLElement) =>
    button
      .getAttribute("aria-describedby")!
      .split(" ")
      .map((id) => document.getElementById(id)!.textContent);

  it("names each entry by its label", () => {
    renderIndex();
    const button = screen.getByRole("button", { name: "AquaVeda v1" });

    expect(button.getAttribute("data-project-entry")).toBe("aquaveda-v1");
  });

  it("describes each entry by its question, identity, status and deployment", () => {
    setMode("explorer");
    renderIndex();

    expect(describedBy(entry("aquaveda-v1"))).toEqual([
      "How does information become coordinated action?",
      "Coordinated Systems",
      "Dormant",
      "No deployment recorded",
    ]);
    expect(describedBy(entry("cybershield"))).toEqual([
      "Why should I trust this conclusion?",
      "Evidence Aggregation",
      "Completed",
      "Vercel · Production",
    ]);
  });

  it("points every description id at a real element, for every entry", () => {
    setMode("explorer");
    renderIndex();

    for (const button of document.querySelectorAll<HTMLElement>(
      "[data-project-entry]",
    )) {
      const ids = button.getAttribute("aria-describedby")!.split(" ");

      // Identity is only described for the projects that record one.
      const hasIdentity = ids.some((id) => id.endsWith("-identity"));
      expect(ids).toHaveLength(hasIdentity ? 4 : 3);
      for (const id of ids) {
        expect(button.querySelector(`[id="${id}"]`), id).not.toBeNull();
      }
    }
  });

  it("keeps DevLens's in-development status audible, not only visible", () => {
    renderIndex();

    expect(describedBy(entry("devlens"))).toContain("No deployment recorded");
  });

  it("describes with the visible text itself, so nothing is read that is not shown", () => {
    setMode("explorer");
    renderIndex();
    const button = entry("cybershield");
    const spoken = describedBy(button).join(" ");

    for (const part of describedBy(button)) {
      expect(button.textContent).toContain(part!);
    }
    expect(spoken).toBe(
      "Why should I trust this conclusion? Evidence Aggregation Completed Vercel · Production",
    );
  });

  it("connects AquaVeda's versions visibly without flattening them", () => {
    setMode("explorer");
    renderIndex();
    const group = document.querySelector('[data-connected="true"]')!;

    expect(group.textContent).toContain("AquaVeda evolution · 3 versions");
    const versions = within(group as HTMLElement).getAllByRole("button");
    expect(
      versions.map((node) => node.getAttribute("data-project-entry")),
    ).toEqual(["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"]);
    expect(
      group.querySelector("ol")!.getAttribute("aria-labelledby"),
    ).toBeTruthy();
    expect(group.querySelectorAll("[aria-hidden='true']").length).toBe(2);
    expect(document.querySelectorAll('[data-connected="true"]')).toHaveLength(
      1,
    );
  });

  it("shows DevLens as active development and never as deployed", () => {
    renderIndex();
    const section = document.querySelector('[data-tier="development"]')!;
    const devlens = within(entry("devlens"));

    expect(
      within(section as HTMLElement).getByRole("heading", {
        name: /Active development/,
      }),
    ).toBeTruthy();
    expect(devlens.getByText("No deployment recorded")).toBeTruthy();
    expect(entry("devlens").textContent).not.toMatch(/vercel|production|live/i);
  });

  it("states a recorded deployment plainly for deployed projects", () => {
    setMode("explorer");
    renderIndex();

    expect(
      within(entry("cybershield")).getByText("Vercel · Production"),
    ).toBeTruthy();
  });

  it("shows registry anatomy only in Engineer mode", () => {
    const { unmount } = renderIndex();
    expect(entry("cybershield").textContent).not.toContain("APPLICATION");
    unmount();

    setMode("explorer");
    const explorer = renderIndex();
    expect(entry("cybershield").textContent).not.toContain("APPLICATION");
    explorer.unmount();

    setMode("engineer");
    renderIndex();
    expect(entry("cybershield").textContent).toContain(
      "cybershield · APPLICATION",
    );
  });

  it("lists the same projects in every mode", () => {
    const idsIn = (mode: ObservatoryMode) => {
      setMode(mode);
      const view = renderIndex();
      const ids = [...document.querySelectorAll("[data-project-entry]")].map(
        (n) => n.getAttribute("data-project-entry"),
      );
      view.unmount();
      return ids;
    };

    const recruiter = idsIn("recruiter").sort();
    expect(idsIn("explorer").sort()).toEqual(recruiter);
    expect(idsIn("engineer").sort()).toEqual(recruiter);
  });
});

describe("Recruiter featured cards", () => {
  const card = (id: string) =>
    within(document.querySelector<HTMLElement>(`[data-featured="${id}"]`)!);

  it("says what each project is and the owner's part, with its links", () => {
    renderIndex();
    const shield = card("cybershield");

    expect(
      shield.getByRole("heading", { level: 4, name: "CyberShield" }),
    ).toBeTruthy();
    expect(shield.getByText(/Check suspicious messages/)).toBeTruthy();
    expect(shield.getByText("Project lead and primary developer")).toBeTruthy();
    expect(shield.getByText("Completed")).toBeTruthy();
    for (const link of shield.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(/^https:/);
      expect(link.getAttribute("rel")).toContain("noopener");
    }
    expect(
      shield.getByRole("link", { name: /Live demo of CyberShield/ }),
    ).toBeTruthy();
    expect(
      shield.getByRole("link", { name: /GitHub repository for CyberShield/ }),
    ).toBeTruthy();
  });

  it("opens the project from its details button", async () => {
    const onSelectProject = vi.fn();
    render(<ProjectsApp projectId={null} onSelectProject={onSelectProject} />);

    await userEvent
      .setup()
      .click(
        screen.getByRole("button", { name: "Project details: AquaVeda v2" }),
      );
    expect(onSelectProject).toHaveBeenCalledWith("aquaveda-v2");
  });

  it("leaves Explorer's index as it was", () => {
    setMode("explorer");
    renderIndex();
    expect(document.querySelector("[data-featured]")).toBeNull();
  });
});

describe("navigating from the index", () => {
  it("hands the project id to the shell callback, and renders nothing itself", async () => {
    const user = userEvent.setup();
    const onSelectProject = vi.fn();
    render(<ProjectsApp projectId={null} onSelectProject={onSelectProject} />);

    await user.click(entry("stocksphere"));

    expect(onSelectProject).toHaveBeenCalledOnce();
    expect(onSelectProject).toHaveBeenCalledWith("stocksphere");
    expect(document.querySelector("article")).toBeNull();
  });

  it("opens an entry from the keyboard", async () => {
    const user = userEvent.setup();
    const onSelectProject = vi.fn();
    render(<ProjectsApp projectId={null} onSelectProject={onSelectProject} />);

    entry("halotask").focus();
    await user.keyboard("{Enter}");

    expect(onSelectProject).toHaveBeenCalledWith("halotask");
  });

  it("opens the shared Project View Engine for the chosen id", async () => {
    const user = userEvent.setup();
    renderIndex(<Harness />);

    await user.click(entry("devlens"));

    expect(
      document.querySelector("article")!.getAttribute("data-project"),
    ).toBe("devlens");
    expect(document.querySelector('[data-view="index"]')).toBeNull();
  });

  it("reaches every registry project through the index", async () => {
    const user = userEvent.setup();
    renderIndex(<Harness />);
    const ids = [...document.querySelectorAll("[data-project-entry]")].map(
      (n) => n.getAttribute("data-project-entry")!,
    );

    for (const id of ids) {
      await user.click(entry(id));
      expect(
        document.querySelector("article")!.getAttribute("data-project"),
        id,
      ).toBe(id);
      await user.click(screen.getByRole("button", { name: "← All projects" }));
      expect(document.querySelector('[data-view="index"]')).not.toBeNull();
    }
  });

  it("moves between AquaVeda versions without passing through the index", async () => {
    const user = userEvent.setup();
    renderIndex(<Harness initial="aquaveda-v0" />);

    // Recruiter lists the versions directly under the title.
    await user.click(screen.getByRole("button", { name: /^v2 · / }));

    expect(
      document.querySelector("article")!.getAttribute("data-project"),
    ).toBe("aquaveda-v2");
  });
});

describe("back navigation and recovery", () => {
  it("offers a way back to the index from a project", async () => {
    const user = userEvent.setup();
    renderIndex(<Harness initial="cybershield" />);

    await user.click(screen.getByRole("button", { name: "← All projects" }));

    expect(document.querySelector('[data-view="index"]')).not.toBeNull();
  });

  it("offers no back button when the shell provides no handler", () => {
    render(<ProjectsApp projectId="cybershield" />);

    expect(screen.queryByRole("button", { name: "← All projects" })).toBeNull();
  });

  it("recovers from an unknown project id by returning to the index", async () => {
    const user = userEvent.setup();
    renderIndex(<Harness initial="does-not-exist" />);

    expect(
      screen.getByText("This project is not in the registry."),
    ).toBeTruthy();
    expect(
      screen.getByRole("region", { name: "Project not found" }),
    ).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "← All projects" }));

    expect(document.querySelector('[data-view="index"]')).not.toBeNull();
  });

  it("is deterministic: the same selection always renders the same view", () => {
    const view = (id: string | null) => {
      const result = render(<ProjectsApp projectId={id} />);
      // React's generated ids differ per render; everything else must match.
      const html = result.container.innerHTML.replace(/_r_[0-9a-z]+_/g, "_id_");
      result.unmount();
      return html;
    };

    expect(view("halotask")).toBe(view("halotask"));
    expect(view(null)).toBe(view(null));
  });
});

describe("focus and scroll on navigation", () => {
  it("does not steal focus when the app first opens", () => {
    renderIndex();

    expect(document.activeElement).toBe(document.body);
  });

  it("starts details at the top and returns to the originating catalog card", async () => {
    const user = userEvent.setup();
    renderIndex(<Harness />);
    (document.querySelector('[role="region"]') as HTMLElement).scrollTop = 240;

    await user.click(entry("cybershield"));

    expect(document.activeElement).toBe(
      screen.getByRole("region", { name: "CyberShield" }),
    );
    expect(screen.getByRole("region", { name: "CyberShield" }).scrollTop).toBe(
      0,
    );

    await user.click(screen.getByRole("button", { name: "← All projects" }));

    expect(document.activeElement).toBe(entry("cybershield"));
    expect(
      screen.getByRole("region", { name: "Project index" }).scrollTop,
    ).toBe(240);
  });

  it("labels the region with the project, including its version", async () => {
    const user = userEvent.setup();
    renderIndex(<Harness />);

    await user.click(entry("aquaveda-v1"));

    expect(screen.getByRole("region", { name: "AquaVeda v1" })).toBeTruthy();
  });
});
