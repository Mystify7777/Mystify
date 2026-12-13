import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import { INVESTIGATIONS } from "@/features/engineer/engine-room/investigation/registry";
import { describeNode } from "@/features/observatory-index/describe";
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
} from "@/features/observatory-index/world";

const world = getWorld();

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
    expect(versions.every((c) => c.basis.type === "registry-version")).toBe(
      true,
    );
  });

  it("connects projects by technology only past the Explorer's threshold", () => {
    const links = world.connections.filter((c) => c.kind === "technology");
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.basis.type).toBe("shared-technologies");
      if (link.basis.type === "shared-technologies") {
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
    }
    expect(getSector(world, "engineering")?.type).toBe("ENGINE");
    expect(connectionsOf(world, "feature:terminal")).toEqual([]);
  });
});

describe("validateWorld", () => {
  const project = (id: string, type: ProjectRecord["type"]) =>
    ({ id, name: id, status: "ACTIVE", summary: id, type }) as ProjectRecord;

  it("reports a project with no layout position", () => {
    const projects = [project("ghost", "APPLICATION")];
    const built = buildWorld({ projects, appIds: new Set() });
    expect(validateWorld(built, projects)).toEqual(
      expect.arrayContaining([
        "project:ghost: position is missing or outside 0..1",
      ]),
    );
  });

  it("reports dangling and self connections, bad sectors and duplicates", () => {
    const broken = {
      ...world,
      nodes: [...world.nodes, { ...world.nodes[0], sectorId: "nowhere" }],
      connections: [
        ...world.connections,
        { ...world.connections[0], id: "dangling", to: "project:nope" },
        { ...world.connections[0], id: "self", to: world.connections[0].from },
      ],
    };
    const problems = validateWorld(broken);
    expect(problems).toEqual(
      expect.arrayContaining([
        `duplicate node id: ${world.nodes[0].id}`,
        `${world.nodes[0].id}: unknown sector nowhere`,
        "dangling: unknown node project:nope",
        `self: connects a node to itself`,
      ]),
    );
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
