import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import { INVESTIGATIONS } from "@/features/engineer/engine-room/investigation/registry";
import { describeNode } from "@/features/observatory-index/describe";
import type { IndexWorld } from "@/features/observatory-index/types";
import {
  buildWorld,
  connectionsOf,
  getNode,
  getSector,
  getWorld,
  neighbours,
  nodeForProject,
  nodesInSector,
  validateWorld,
  type WorldSources,
} from "@/features/observatory-index/world";

const world = getWorld();
/** A mutable copy, so a test can break it on purpose. */
type Writable<T> = { -readonly [K in keyof T]: T[K] };
const copy = (): Writable<IndexWorld> => JSON.parse(JSON.stringify(world));

describe("the Observatory Index world", () => {
  it("passes every structural check", () => {
    expect(validateWorld(world)).toEqual([]);
  });

  it("has a node for every registry project, and refers to it by ID only", () => {
    const projects = getProjects();
    for (const project of projects) {
      expect(nodeForProject(world, project.id)?.ref).toEqual({
        kind: "project",
        projectId: project.id,
      });
    }
    // No project text is copied into the world.
    const text = JSON.stringify(world);
    for (const project of projects) {
      expect(text).not.toContain(project.summary);
    }
  });

  it("groups projects by their registry type", () => {
    const byType = (type: string) =>
      getProjects()
        .filter((project) => project.type === type)
        .map((project) => `project:${project.id}`)
        .sort();
    expect(
      nodesInSector(world, "applications")
        .map((node) => node.id)
        .sort(),
    ).toEqual(byType("APPLICATION"));
    expect(nodesInSector(world, "libraries").map((node) => node.id)).toEqual(
      byType("LIBRARY"),
    );
  });

  it("keeps only sectors that hold something", () => {
    expect(world.sectors.map((sector) => sector.id)).not.toContain(
      "experiments",
    );
    for (const sector of world.sectors) {
      expect(nodesInSector(world, sector.id).length).toBeGreaterThan(0);
    }
  });

  it("connects the AquaVeda versions from the registry, in order", () => {
    const versions = world.connections.filter((c) => c.kind === "version");
    expect(versions.map((c) => [c.from, c.to])).toEqual([
      ["project:aquaveda-v0", "project:aquaveda-v1"],
      ["project:aquaveda-v1", "project:aquaveda-v2"],
    ]);
  });

  it("connects projects by technology only past the Explorer's threshold", () => {
    const links = world.connections.filter((c) => c.kind === "technology");
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      if (link.kind === "technology") {
        expect(link.basis.technologies.length).toBeGreaterThanOrEqual(2);
      }
      expect(link.from < link.to).toBe(true);
    }
    const ids = links.map((link) => link.id);
    expect(new Set(ids).size).toBe(ids.length);
    // Version-chain members are not repeated as technology links.
    expect(
      links.some(
        (link) =>
          link.from.startsWith("project:aquaveda") &&
          link.to.startsWith("project:aquaveda"),
      ),
    ).toBe(false);
  });

  it("links the Engine Room to each project it has an investigation of", () => {
    const links = world.connections.filter((c) => c.kind === "investigates");
    expect(links.map((c) => [c.from, c.to, c.basis]).sort()).toEqual(
      INVESTIGATIONS.map((item) => [
        "feature:engine-room",
        `project:${item.projectId}`,
        { type: "investigation", investigationId: item.id },
      ]).sort(),
    );
    expect(
      neighbours(world, "project:halotask").map((n) => n.node.id),
    ).toContain("feature:engine-room");
  });

  it("gives a tool a node only when it has a relationship to show", () => {
    const tools = world.nodes.filter((node) => node.ref.kind === "feature");
    expect(tools.map((node) => node.id)).toEqual(["feature:engine-room"]);
    for (const tool of tools) {
      expect(connectionsOf(world, tool.id).length).toBeGreaterThan(0);
    }
  });

  it("describes nodes from their sources, not from the world", () => {
    expect(describeNode(getNode(world, "project:aquaveda-v1")!)?.title).toBe(
      "AquaVeda v1",
    );
    expect(describeNode(getNode(world, "feature:engine-room")!)?.title).toBe(
      "Engine Room",
    );
  });

  it("keeps entity locations and discovery out of the sectors", () => {
    for (const sector of world.sectors) {
      expect(Object.keys(sector).sort()).toEqual(
        ["accessibility", "anchor", "id", "name", "summary", "type"].sort(),
      );
      expect(sector.accessibility).toBe("OPEN");
    }
    expect(getSector(world, "engineering")?.type).toBe("ENGINE");
  });

  it("keeps nodes apart enough to be told apart", () => {
    for (const a of world.nodes) {
      for (const b of world.nodes) {
        if (a.id >= b.id) continue;
        const distance = Math.hypot(
          a.position.x - b.position.x,
          a.position.y - b.position.y,
        );
        expect(distance, `${a.id} and ${b.id}`).toBeGreaterThan(0.07);
      }
    }
  });
});

describe("the world is read-only all the way down", () => {
  it("rejects a change to a nested position, anchor or basis", () => {
    const node = world.nodes[0];
    const tech = world.connections.find((c) => c.kind === "technology")!;
    expect(() => {
      (node.position as { x: number }).x = 0.5;
    }).toThrow(TypeError);
    expect(() => {
      (world.sectors[0].anchor as { y: number }).y = 0.5;
    }).toThrow(TypeError);
    expect(() => {
      if (tech.kind === "technology") {
        (tech.basis.technologies as string[]).push("Fortran");
      }
    }).toThrow(TypeError);
    expect(() => {
      (world.connections as unknown[]).push({});
    }).toThrow(TypeError);
  });

  it("freezes every object, not only the arrays", () => {
    const unfrozen: string[] = [];
    const walk = (value: unknown, path: string) => {
      if (value === null || typeof value !== "object") return;
      if (!Object.isFrozen(value)) unfrozen.push(path);
      Object.entries(value).forEach(([key, inner]) =>
        walk(inner, `${path}.${key}`),
      );
    };
    walk(world, "world");
    expect(unfrozen).toEqual([]);
  });
});

describe("a world built from other sources", () => {
  const record = (
    id: string,
    type: ProjectRecord["type"],
    extra: Partial<ProjectRecord> = {},
  ) =>
    ({
      id,
      name: id,
      status: "ACTIVE",
      summary: id,
      type,
      ...extra,
    }) as ProjectRecord;

  it("uses only what it is given", () => {
    const projects = [
      record("ghost", "APPLICATION", { successor: "ghost-2" }),
      record("ghost-2", "APPLICATION", { predecessor: "ghost" }),
    ];
    const built = buildWorld({
      projects,
      appIds: new Set(),
      investigations: [],
    });

    expect(built.nodes.map((node) => node.id)).toEqual([
      "project:ghost",
      "project:ghost-2",
    ]);
    expect(built.connections.map((c) => c.id)).toEqual([
      "version:ghost:ghost-2",
    ]);
    expect(built.sectors.map((sector) => sector.id)).toEqual(["applications"]);
  });

  it("leaves out a tool whose app does not exist", () => {
    const built = buildWorld({
      projects: [],
      appIds: new Set(),
      investigations: [],
    });
    expect(built.nodes).toEqual([]);
  });
});

describe("validateWorld on a malformed world", () => {
  const sources = (): WorldSources => ({
    projects: getProjects(),
    appIds: new Set(["engine-room", "terminal"]),
    investigations: INVESTIGATIONS,
  });
  const problemsOf = (broken: IndexWorld, from = sources()) =>
    validateWorld(broken, from);

  it("reports a project with no layout position", () => {
    const projects = [{ id: "ghost", type: "APPLICATION" }] as ProjectRecord[];
    const built = buildWorld({
      projects,
      appIds: new Set(),
      investigations: [],
    });
    expect(
      validateWorld(built, {
        projects,
        appIds: new Set(),
        investigations: [],
      }),
    ).toContain("project:ghost: position is missing or outside 0..1");
  });

  it("reports duplicates, a bad sector and an empty sector", () => {
    const broken = copy();
    broken.nodes = [
      ...broken.nodes,
      { ...broken.nodes[0], sectorId: "nowhere" },
    ];
    broken.sectors = [...broken.sectors, { ...broken.sectors[0], id: "empty" }];
    expect(problemsOf(broken)).toEqual(
      expect.arrayContaining([
        `duplicate node id: ${broken.nodes[0].id}`,
        `${broken.nodes[0].id}: unknown sector nowhere`,
        "empty: sector holds no nodes",
      ]),
    );
  });

  it("reports a project placed in a sector its type does not belong to", () => {
    const broken = copy();
    const node = broken.nodes.find((n) => n.id === "project:devlens")!;
    (node as { sectorId: string }).sectorId = "systems";
    expect(problemsOf(broken)).toContain(
      "project:devlens: sector systems does not match its type LIBRARY",
    );
  });

  it("reports a tool node whose app does not exist", () => {
    const missing = { ...sources(), appIds: new Set<string>() };
    expect(problemsOf(copy(), missing)).toContain(
      "feature:engine-room: no app engine-room",
    );
  });

  it("reports dangling and self connections", () => {
    const broken = copy();
    broken.connections = [
      ...broken.connections,
      { ...broken.connections[0], id: "dangling", to: "project:nope" },
      { ...broken.connections[0], id: "self", to: broken.connections[0].from },
    ];
    expect(problemsOf(broken)).toEqual(
      expect.arrayContaining([
        "dangling: unknown node project:nope",
        "self: connects a node to itself",
      ]),
    );
  });

  it("reports a connection that rests on the wrong kind of fact", () => {
    const broken = copy();
    const link = broken.connections.find((c) => c.kind === "technology")!;
    (link as { basis: unknown }).basis = {
      type: "investigation",
      investigationId: "x",
    };
    expect(problemsOf(broken)).toContain(
      `${link.id}: a technology connection cannot rest on investigation`,
    );
  });

  it("reports a version link the registry does not state", () => {
    const broken = copy();
    const link = broken.connections.find((c) => c.kind === "version")!;
    (link as { to: string }).to = "project:devlens";
    expect(problemsOf(broken)).toContain(
      `${link.id}: the registry does not make project:devlens the successor of ${link.from}`,
    );
  });

  it("reports a technology link that is not really shared", () => {
    const broken = withTechnologies(["Fortran", "COBOL"]);
    expect(problemsOf(broken.world)).toContain(
      `${broken.id}: lists a technology not shared by both projects`,
    );
  });

  it("reports a technology link with too few shared technologies", () => {
    const broken = withTechnologies(["Fortran"]);
    expect(problemsOf(broken.world)).toContain(
      `${broken.id}: fewer than 2 shared technologies`,
    );
  });

  it.each(["version", "technology", "investigates"] as const)(
    "reports a %s connection that has gone missing",
    (kind) => {
      const broken = copy();
      const gone = broken.connections.find((c) => c.kind === kind)!;
      broken.connections = broken.connections.filter((c) => c !== gone);

      expect(problemsOf(broken)).toContain(`missing connection: ${gone.id}`);
    },
  );

  it("is silent about a connection that was never expected to exist", () => {
    const fewer = { ...sources(), investigations: [] };
    const built = buildWorld(fewer);
    expect(validateWorld(built, fewer)).toEqual([]);
  });

  it("reports a tool node that has gone missing", () => {
    const broken = copy();
    broken.nodes = broken.nodes.filter((n) => n.id !== "feature:engine-room");

    expect(problemsOf(broken)).toContain("tool engine-room has no node");
  });

  it("reports an investigation claimed by a tool other than the Engine Room", () => {
    const broken = copy();
    const link = broken.connections.find((c) => c.kind === "investigates")!;
    broken.nodes = [
      ...broken.nodes,
      {
        id: "feature:terminal",
        sectorId: "engineering",
        ref: { kind: "feature", appId: "terminal" },
        position: { x: 0.9, y: 0.7 },
      },
    ];
    (link as { from: string }).from = "feature:terminal";

    expect(problemsOf(broken)).toContain(
      `${link.id}: only the Engine Room has investigations, not feature:terminal`,
    );
  });

  it("reports a technology listed twice to reach the minimum", () => {
    const first = world.connections.find((c) => c.kind === "technology")!;
    if (first.kind !== "technology") throw new Error("expected technology");
    const only = first.basis.technologies[0];
    const broken = withTechnologies([only, only]);

    expect(problemsOf(broken.world)).toContain(
      `${broken.id}: lists a technology more than once`,
    );
  });

  it("reports an investigation link the Engine Room does not have", () => {
    const broken = copy();
    const link = broken.connections.find((c) => c.kind === "investigates")!;
    (link as { to: string }).to = "project:devlens";
    expect(problemsOf(broken)).toContain(
      `${link.id}: no investigation ${link.id.split(":").pop()} of project:devlens`,
    );
  });
});

function withTechnologies(technologies: string[]) {
  const broken = copy();
  const link = broken.connections.find((c) => c.kind === "technology")!;
  (link.basis as unknown as { technologies: string[] }).technologies =
    technologies;
  return { world: broken, id: link.id };
}
