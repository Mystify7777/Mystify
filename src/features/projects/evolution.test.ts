import { describe, expect, it } from "vitest";
import type { ProjectRecord } from "@/data/registry/types";
import { buildEvolutionChain } from "@/features/projects/evolution";
import { makeSources, project } from "@/features/projects/fixtures";

const version = (
  n: number,
  predecessor: string | null,
  successor: string | null,
  overrides: Partial<ProjectRecord> = {},
) =>
  project({
    id: `v${n}`,
    name: "Versioned",
    version: n,
    predecessor,
    successor,
    ...overrides,
  });

const idsOf = (start: ProjectRecord, all: ProjectRecord[]) => {
  const chain = buildEvolutionChain(start, makeSources({ projects: all }));
  return chain ? chain.map((node) => node.id) : null;
};

describe("buildEvolutionChain", () => {
  const v0 = version(0, null, "v1");
  const v1 = version(1, "v0", "v2");
  const v2 = version(2, "v1", null);
  const all = [v0, v1, v2];

  it("orders oldest first regardless of where you start", () => {
    expect(idsOf(v0, all)).toEqual(["v0", "v1", "v2"]);
    expect(idsOf(v1, all)).toEqual(["v0", "v1", "v2"]);
    expect(idsOf(v2, all)).toEqual(["v0", "v1", "v2"]);
  });

  it("returns null for a project with no relatives", () => {
    const solo = project({ id: "solo" });

    expect(
      buildEvolutionChain(solo, makeSources({ projects: [solo] })),
    ).toBeNull();
  });

  it("returns null when the only references are dangling", () => {
    const orphan = version(1, "missing", "also-missing");

    expect(idsOf(orphan, [orphan])).toBeNull();
  });

  it("keeps the reachable part of a chain with a dangling link", () => {
    const tail = version(2, "v1", null);
    const middle = version(1, "gone", "v2");

    expect(idsOf(middle, [middle, tail])).toEqual(["v1", "v2"]);
  });

  it("stops at a cycle instead of looping forever", () => {
    const a = version(1, "b", "b");
    const b = version(2, "a", "a");
    // Ids line up with the references above.
    const looped = [
      { ...a, id: "a" },
      { ...b, id: "b" },
    ];

    expect(idsOf(looped[0], looped)).toEqual(["b", "a"]);
  });

  it("marks only the starting project as current and labels versions", () => {
    const nodes = buildEvolutionChain(v1, makeSources({ projects: all }))!;

    expect(nodes.filter((n) => n.isCurrent).map((n) => n.id)).toEqual(["v1"]);
    expect(nodes.map((n) => n.versionLabel)).toEqual(["v0", "v1", "v2"]);
  });

  it("uses a null version label when the registry records none", () => {
    const a = project({ id: "a", successor: "b" });
    const b = project({ id: "b", predecessor: "a" });

    const nodes = buildEvolutionChain(a, makeSources({ projects: [a, b] }))!;

    expect(nodes.map((n) => n.versionLabel)).toEqual([null, null]);
  });
});
