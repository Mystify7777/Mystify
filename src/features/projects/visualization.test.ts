import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import { makeSources, project } from "@/features/projects/fixtures";
import {
  applyLens,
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

    expect(graph.center).toEqual({ id: "cybershield", label: "CyberShield" });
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
