import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import { makeSources, project } from "@/features/projects/fixtures";
import {
  applyLens,
  arrangeVisualization,
  buildVisualizationGraph,
  type VisualizationGraph,
} from "@/features/projects/visualization";
import { registrySources } from "@/features/projects/sources";

const real = (id: string) => getProjects().find((item) => item.id === id)!;
const graphOf = (id: string) =>
  buildVisualizationGraph(real(id), registrySources);

const deepFreeze = <T>(value: T): T => {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
};

describe("buildVisualizationGraph", () => {
  it("derives nodes only from registry facts", () => {
    const graph = graphOf("cybershield");

    expect(graph.center).toEqual({
      id: "cybershield",
      label: "CyberShield",
      version: null,
    });
    expect(graph.nodes.map((n) => n.id)).toEqual([
      "deployment",
      "repository",
      "technology:React",
      "technology:Vite",
      "technology:Node.js",
      "technology:Express",
      "technology:MongoDB",
      "technology:Python",
      "technology:FastAPI",
    ]);
  });

  it("links AquaVeda versions to their neighbours", () => {
    const ids = graphOf("aquaveda-v1").nodes.map((n) => n.id);

    expect(ids).toContain("predecessor:aquaveda-v0");
    expect(ids).toContain("successor:aquaveda-v2");
  });

  it("omits nodes the project does not have", () => {
    const bare = project({ id: "bare" });
    const graph = buildVisualizationGraph(
      bare,
      makeSources({ projects: [bare] }),
    );

    expect(graph.nodes).toEqual([]);
  });

  it("ignores a repository recorded as NONE", () => {
    const none = project({ id: "none", repository: { host: "NONE" } });
    const graph = buildVisualizationGraph(
      none,
      makeSources({ projects: [none] }),
    );

    expect(graph.nodes.find((n) => n.kind === "repository")).toBeUndefined();
  });
});

describe("version neighbours", () => {
  it("name the record they lead to, and say which version this is", () => {
    const graph = graphOf("aquaveda-v1");

    expect(graph.center.version).toBe("v1");
    const byKind = (kind: string) => graph.nodes.find((n) => n.kind === kind);
    expect(byKind("predecessor")?.projectId).toBe("aquaveda-v0");
    expect(byKind("successor")?.projectId).toBe("aquaveda-v2");
  });

  it("are the only nodes that lead anywhere", () => {
    for (const project of getProjects()) {
      const graph = buildVisualizationGraph(project, registrySources);
      for (const node of graph.nodes) {
        const isVersion =
          node.kind === "predecessor" || node.kind === "successor";
        expect(node.projectId !== undefined, `${project.id} ${node.id}`).toBe(
          isVersion,
        );
      }
    }
  });
});

describe("arrangeVisualization", () => {
  const plateOf = (id: string, lens: Parameters<typeof applyLens>[1]) =>
    arrangeVisualization(applyLens(graphOf(id), lens));

  it("sorts the facts into the groups the registry actually has", () => {
    const plate = plateOf("aquaveda-v1", "constellation");

    expect(plate.title).toBe("AquaVeda");
    expect(plate.version).toBe("v1");
    expect(plate.earlier?.projectId).toBe("aquaveda-v0");
    expect(plate.later?.projectId).toBe("aquaveda-v2");
    expect(plate.repository?.label).toBe("GitHub");
    expect(plate.deployment).toBeNull(); // none recorded: nothing is invented
    expect(plate.technologies.map((n) => n.label)).toEqual([
      "React",
      "Vite",
      "Node.js",
      "Express",
      "MongoDB",
      "Leaflet",
    ]);
    expect(plate.empty).toBe(false);
  });

  it("holds exactly the nodes of the lens it was given, no more", () => {
    for (const lens of ["summary", "constellation", "structure"] as const) {
      const visualization = applyLens(graphOf("cybershield"), lens);
      const plate = arrangeVisualization(visualization);
      const arranged = [
        plate.earlier,
        plate.later,
        plate.deployment,
        plate.repository,
        ...plate.technologies,
      ].filter(Boolean);
      expect(arranged.map((n) => n!.id).sort(), lens).toEqual(
        visualization.nodes.map((n) => n.id).sort(),
      );
      expect(plate.hiddenCount).toBe(visualization.hiddenCount);
    }
  });

  it("keeps the summary's overflow count and the lens's own caption", () => {
    const plate = plateOf("cybershield", "summary");
    expect(plate.hiddenCount).toBeGreaterThan(0);
    expect(plate.caption).toBe("Stack and deployment at a glance");
    expect(plateOf("cybershield", "constellation").caption).toBe(
      "What the registry records",
    );
  });

  it("is empty only when the registry records none of it", () => {
    const bare = project({ id: "bare", name: "Bare" });
    const graph = buildVisualizationGraph(
      bare,
      makeSources({ projects: [bare] }),
    );

    const plate = arrangeVisualization(applyLens(graph, "constellation"));

    expect(plate.empty).toBe(true);
    expect(plate.technologies).toEqual([]);
    expect(plate.title).toBe("Bare");
    expect(plateOf("devlens", "constellation").empty).toBe(false);
  });
});

describe("applyLens", () => {
  const graph = graphOf("halotask"); // 1 deployment + 1 repository + 6 technologies

  it("never changes the underlying graph", () => {
    const frozen = deepFreeze(structuredClone(graph)) as VisualizationGraph;

    expect(() => {
      applyLens(frozen, "summary");
      applyLens(frozen, "constellation");
      applyLens(frozen, "structure");
    }).not.toThrow();
    expect(frozen).toEqual(graph);
  });

  it("summary is bounded and says how much it left out", () => {
    const view = applyLens(graph, "summary");

    expect(view.nodes).toHaveLength(6);
    expect(view.hiddenCount).toBe(2);
    expect(view.nodes.map((n) => n.kind).slice(0, 2)).toEqual([
      "deployment",
      "repository",
    ]);
  });

  it("constellation and structure draw the same complete node set", () => {
    const constellation = applyLens(graph, "constellation");
    const structure = applyLens(graph, "structure");

    expect(constellation.hiddenCount).toBe(0);
    expect(constellation.nodes.map((n) => n.id)).toEqual(
      graph.nodes.map((n) => n.id),
    );
    expect(structure.nodes.map((n) => n.id)).toEqual(
      constellation.nodes.map((n) => n.id),
    );
  });

  it("summary nodes are a subset of the full set, in the same order", () => {
    const summary = applyLens(graph, "summary").nodes.map((n) => n.id);
    const full = applyLens(graph, "structure").nodes.map((n) => n.id);

    expect(summary.every((id) => full.includes(id))).toBe(true);
    expect(summary).toEqual(full.filter((id) => summary.includes(id)));
  });

  describe("when a long stack competes with the version chain", () => {
    const middle = project({
      id: "mid",
      name: "Mid",
      version: 1,
      predecessor: "old",
      successor: "new",
      deployment: { platform: "VERCEL", environment: "PRODUCTION" },
      repository: { host: "GITHUB", owner: "o", repo: "r" },
      technologies: ["A", "B", "C", "D", "E", "F", "G", "H"],
    });
    const sources = makeSources({
      projects: [
        middle,
        project({ id: "old", name: "Mid", version: 0 }),
        project({ id: "new", name: "Mid", version: 2 }),
      ],
    });
    const crowded = buildVisualizationGraph(middle, sources);

    it("keeps deployment, source and both version links", () => {
      const kinds = applyLens(crowded, "summary").nodes.map((n) => n.kind);

      expect(kinds).toEqual(
        expect.arrayContaining([
          "deployment",
          "repository",
          "predecessor",
          "successor",
        ]),
      );
    });

    it("spends the remaining room on technologies and says what it left out", () => {
      const view = applyLens(crowded, "summary");

      expect(view.nodes).toHaveLength(6);
      expect(view.nodes.filter((n) => n.kind === "technology")).toHaveLength(2);
      expect(view.hiddenCount).toBe(6);
    });

    it("keeps the technologies it shows in registry order", () => {
      const shown = applyLens(crowded, "summary")
        .nodes.filter((n) => n.kind === "technology")
        .map((n) => n.label);

      expect(shown).toEqual(["A", "B"]);
    });

    it("shows every node in the other lenses", () => {
      expect(applyLens(crowded, "constellation").nodes).toHaveLength(12);
      expect(applyLens(crowded, "structure").nodes).toHaveLength(12);
    });
  });

  it("exposes registry identifiers only in the structure lens", () => {
    expect(
      applyLens(graph, "summary").nodes.every((n) => n.identifier === null),
    ).toBe(true);
    expect(
      applyLens(graph, "constellation").nodes.every(
        (n) => n.identifier === null,
      ),
    ).toBe(true);
    expect(
      applyLens(graph, "structure").nodes.every((n) => n.identifier === n.id),
    ).toBe(true);
  });

  it("summary drops node detail; the other lenses keep it", () => {
    const deployment = (lens: "summary" | "constellation" | "structure") =>
      applyLens(graph, lens).nodes.find((n) => n.kind === "deployment")!;

    expect(deployment("summary").detail).toBeNull();
    expect(deployment("constellation").detail).toBe(
      "Production · https://halotask-pro.vercel.app",
    );
  });

  it("gives each lens its own vocabulary for the same node", () => {
    const tag = (lens: "summary" | "constellation" | "structure") =>
      applyLens(graph, lens).nodes.find((n) => n.kind === "technology")!.tag;

    expect(
      new Set([tag("summary"), tag("constellation"), tag("structure")]).size,
    ).toBe(3);
  });
});
