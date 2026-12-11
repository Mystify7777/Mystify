import { describe, expect, it } from "vitest";
import type { ProjectRecord } from "@/data/registry/types";
import {
  EMPTY_FILTERS,
  buildExplorerProjects,
  buildFacets,
  buildRelated,
  filterProjects,
  groupProjects,
  hasActiveFilters,
  toggleValue,
} from "@/features/explorer/explorer-model";

const make = (
  id: string,
  extra: Partial<ProjectRecord> = {},
): ProjectRecord => ({
  id,
  name: id.toUpperCase(),
  summary: `${id} summary`,
  type: "APPLICATION",
  status: "ACTIVE",
  ...extra,
});

const records: ProjectRecord[] = [
  make("a", { technologies: ["React", "Node.js", "MongoDB"] }),
  make("b", {
    type: "SYSTEM",
    status: "COMPLETED",
    technologies: ["react", "Node.js", "Docker"],
  }),
  make("c", { technologies: ["Java"], status: "PLANNED" }),
  make("v0", { version: 0, successor: "v1", status: "ARCHIVED" }),
  make("v1", { version: 1, predecessor: "v0", successor: null }),
  make("bare"),
];

const byId = new Map(records.map((record) => [record.id, record]));
const sources = { getProject: (id: string) => byId.get(id) };
const projects = buildExplorerProjects(records, sources);
const ids = (list: { id: string }[]) => list.map((item) => item.id);

describe("buildExplorerProjects", () => {
  it("keeps one entry per registry project, in registry order", () => {
    expect(ids(projects)).toEqual(["a", "b", "c", "v0", "v1", "bare"]);
  });

  it("never invents technologies or evolution", () => {
    const bare = projects.find((p) => p.id === "bare");
    expect(bare?.technologies).toEqual([]);
    expect(bare?.evolution).toBeNull();
  });

  it("de-duplicates technologies case-insensitively", () => {
    const [dupe] = buildExplorerProjects(
      [make("d", { technologies: ["React", "react", " React "] })],
      sources,
    );
    expect(dupe.technologies).toEqual(["React"]);
  });

  it("builds the version chain from registry links", () => {
    const v0 = projects.find((p) => p.id === "v0");
    expect(v0?.evolution?.map((node) => node.id)).toEqual(["v0", "v1"]);
  });
});

describe("filterProjects", () => {
  it("returns everything with no filters", () => {
    expect(filterProjects(projects, EMPTY_FILTERS)).toHaveLength(6);
  });

  it("filters by type and status (OR within a dimension)", () => {
    expect(
      ids(filterProjects(projects, { ...EMPTY_FILTERS, types: ["SYSTEM"] })),
    ).toEqual(["b"]);
    expect(
      ids(
        filterProjects(projects, {
          ...EMPTY_FILTERS,
          statuses: ["PLANNED", "COMPLETED"],
        }),
      ),
    ).toEqual(["b", "c"]);
  });

  it("requires every selected technology (AND), case-insensitively", () => {
    expect(
      ids(
        filterProjects(projects, {
          ...EMPTY_FILTERS,
          technologies: ["react"],
        }),
      ),
    ).toEqual(["a", "b"]);
    expect(
      ids(
        filterProjects(projects, {
          ...EMPTY_FILTERS,
          technologies: ["react", "mongodb"],
        }),
      ),
    ).toEqual(["a"]);
  });

  it("filters to projects with version history", () => {
    expect(
      ids(filterProjects(projects, { ...EMPTY_FILTERS, evolvedOnly: true })),
    ).toEqual(["v0", "v1"]);
  });

  it("searches name, summary and technology with all tokens required", () => {
    const search = (query: string) =>
      ids(filterProjects(projects, { ...EMPTY_FILTERS, query }));
    expect(search("docker")).toEqual(["b"]);
    expect(search("react node")).toEqual(["a", "b"]);
    expect(search("react java")).toEqual([]);
    expect(search("   ")).toHaveLength(6);
  });

  it("combines dimensions with AND", () => {
    expect(
      filterProjects(projects, {
        ...EMPTY_FILTERS,
        types: ["SYSTEM"],
        technologies: ["mongodb"],
      }),
    ).toEqual([]);
  });
});

describe("buildFacets", () => {
  it("offers only values present in the data", () => {
    const facets = buildFacets(projects, EMPTY_FILTERS);
    expect(facets.types.map((o) => o.value)).toEqual(["APPLICATION", "SYSTEM"]);
    expect(facets.statuses.map((o) => o.value)).toEqual([
      "ACTIVE",
      "COMPLETED",
      "PLANNED",
      "ARCHIVED",
    ]);
  });

  it("counts what each option would return given the other filters", () => {
    const facets = buildFacets(projects, {
      ...EMPTY_FILTERS,
      technologies: ["react"],
    });
    const status = (value: string) =>
      facets.statuses.find((o) => o.value === value)?.count;
    expect(status("ACTIVE")).toBe(1);
    expect(status("COMPLETED")).toBe(1);
    expect(status("PLANNED")).toBe(0);
    const docker = facets.technologies.find((o) => o.value === "docker");
    expect(docker?.count).toBe(1);
    const java = facets.technologies.find((o) => o.value === "java");
    expect(java?.count).toBe(0);
  });

  it("merges differently-cased technologies and sorts by use, then name", () => {
    const { technologies } = buildFacets(projects, EMPTY_FILTERS);
    // "React" (a) and "react" (b) are one technology; first spelling wins.
    expect(technologies.filter((o) => o.value === "react")).toHaveLength(1);
    expect(technologies.find((o) => o.value === "react")?.label).toBe("React");
    // Node.js and React are each used twice: tied, so alphabetical.
    expect(technologies.slice(0, 2).map((o) => o.label)).toEqual([
      "Node.js",
      "React",
    ]);
    expect(technologies[technologies.length - 1].label).toBe("MongoDB");
  });
});

describe("buildRelated", () => {
  it("relates projects only through enough shared technologies", () => {
    const a = projects.find((p) => p.id === "a")!;
    const related = buildRelated(a, projects);
    expect(related.sharedTechnology).toEqual([
      {
        id: "b",
        label: "B",
        statusLabel: "Completed",
        sharedTechnologies: ["React", "Node.js"],
      },
    ]);
  });

  it("does not relate projects on a single shared technology", () => {
    const c = projects.find((p) => p.id === "c")!;
    expect(buildRelated(c, projects).sharedTechnology).toEqual([]);
  });

  it("returns nothing for a project with no recorded technologies", () => {
    const bare = projects.find((p) => p.id === "bare")!;
    expect(buildRelated(bare, projects)).toEqual({
      evolution: null,
      sharedTechnology: [],
    });
  });

  it("exposes version history and keeps chain members out of tech matches", () => {
    const v1 = projects.find((p) => p.id === "v1")!;
    const related = buildRelated(v1, projects);
    expect(related.evolution?.map((n) => n.id)).toEqual(["v0", "v1"]);
    expect(related.sharedTechnology).toEqual([]);
  });
});

describe("helpers", () => {
  it("toggles values without mutating", () => {
    const base = ["x"];
    expect(toggleValue(base, "y")).toEqual(["x", "y"]);
    expect(toggleValue(base, "x")).toEqual([]);
    expect(base).toEqual(["x"]);
  });

  it("detects active filters", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, query: " x " })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, query: "  " })).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, evolvedOnly: true })).toBe(
      true,
    );
  });
});

describe("groupProjects", () => {
  const catalogue = buildExplorerProjects(
    [
      make("x", { technologies: ["React"] }),
      make("y", { type: "SYSTEM", technologies: ["React", "Docker"] }),
      make("z", { type: "SYSTEM", status: "COMPLETED" }),
    ],
    { getProject: () => undefined },
  );
  const shape = (results: typeof catalogue, mode: "type" | "technology") =>
    groupProjects(results, mode).map((group) => [
      group.key,
      group.projects.map((project) => project.id),
    ]);

  it("groups by recorded project type", () => {
    expect(shape(catalogue, "type")).toEqual([
      ["APPLICATION", ["x"]],
      ["SYSTEM", ["y", "z"]],
    ]);
  });

  it("groups only what survived the filters", () => {
    const systems = filterProjects(catalogue, {
      ...EMPTY_FILTERS,
      types: ["SYSTEM"],
    });
    expect(shape(systems, "technology")).toEqual([
      ["docker", ["y"]],
      ["react", ["y"]],
      ["", ["z"]],
    ]);
    expect(groupProjects([], "type")).toEqual([]);
  });
});
