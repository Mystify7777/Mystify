import { appRegistry } from "@/components/shell/apps/app-registry";
import { getProject, getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import {
  FEATURE_NODES,
  POSITIONS,
  SECTOR_FOR_PROJECT_TYPE,
  SECTORS,
} from "@/features/observatory-index/authored";
import type {
  Connection,
  IndexNode,
  IndexWorld,
  NodeId,
  Sector,
  SectorId,
} from "@/features/observatory-index/types";
import {
  buildExplorerProjects,
  buildRelated,
} from "@/features/explorer/explorer-model";
import { INVESTIGATIONS } from "@/features/engineer/engine-room/investigation/registry";
import { registrySources } from "@/features/projects/sources";

export const projectNodeId = (projectId: string): NodeId =>
  `project:${projectId}`;

export interface WorldSources {
  projects: readonly ProjectRecord[];
  appIds: ReadonlySet<string>;
}

const DEFAULT_SOURCES = (): WorldSources => ({
  projects: getProjects(),
  appIds: new Set(appRegistry.all().map((app) => app.id)),
});

/**
 * Builds the world from the registry. Projects become nodes, version links and
 * technology overlaps become connections, and both come from the same code the
 * Explorer uses, so the two can never disagree about what is related.
 */
export function buildWorld(
  sources: WorldSources = DEFAULT_SOURCES(),
): IndexWorld {
  const projectNodes: IndexNode[] = sources.projects.map((project) => ({
    id: projectNodeId(project.id),
    sectorId: SECTOR_FOR_PROJECT_TYPE[project.type],
    ref: { kind: "project", projectId: project.id },
    position: POSITIONS[projectNodeId(project.id)] ?? { x: NaN, y: NaN },
  }));
  const featureNodes: IndexNode[] = FEATURE_NODES.filter(
    (node) => node.ref.kind !== "feature" || sources.appIds.has(node.ref.appId),
  ).map((node) => ({
    ...node,
    position: POSITIONS[node.id] ?? { x: NaN, y: NaN },
  }));
  const nodes = [...projectNodes, ...featureNodes];

  // Only sectors that hold something are part of the world.
  const inhabited = new Set(nodes.map((node) => node.sectorId));
  const sectors: Sector[] = SECTORS.filter((sector) =>
    inhabited.has(sector.id),
  );

  const explorer = buildExplorerProjects(sources.projects, registrySources);
  const connections: Connection[] = [];
  const seenTechnology = new Set<string>();

  for (const project of explorer) {
    const record = sources.projects.find((item) => item.id === project.id);
    if (record?.successor) {
      connections.push({
        id: `version:${record.id}:${record.successor}`,
        kind: "version",
        from: projectNodeId(record.id),
        to: projectNodeId(record.successor),
        basis: { type: "registry-version" },
      });
    }
    for (const related of buildRelated(project, explorer).sharedTechnology) {
      const [a, b] = [project.id, related.id].sort();
      const id = `technology:${a}:${b}`;
      if (seenTechnology.has(id)) continue;
      seenTechnology.add(id);
      connections.push({
        id,
        kind: "technology",
        from: projectNodeId(a),
        to: projectNodeId(b),
        basis: {
          type: "shared-technologies",
          technologies: related.sharedTechnologies,
        },
      });
    }
  }

  // Each Engine Room investigation is about one project. The registry of
  // investigations states that, so the connection is read from it.
  const nodeIds = new Set(nodes.map((node) => node.id));
  const investigations: Connection[] = INVESTIGATIONS.flatMap((item) => {
    const to = projectNodeId(item.projectId);
    return nodeIds.has("feature:engine-room") && nodeIds.has(to)
      ? [
          {
            id: `investigates:engine-room:${item.id}`,
            kind: "investigates" as const,
            from: "feature:engine-room",
            to,
            basis: { type: "investigation" as const, investigationId: item.id },
          },
        ]
      : [];
  });

  return Object.freeze({
    sectors: Object.freeze(sectors),
    nodes: Object.freeze(nodes),
    connections: Object.freeze([...connections, ...investigations]),
  });
}

let cached: IndexWorld | undefined;
/** The world for the running app. Built once: it does not change. */
export function getWorld(): IndexWorld {
  return (cached ??= buildWorld());
}

/* -------------------------------- selectors -------------------------------- */

export function getNode(world: IndexWorld, id: NodeId): IndexNode | undefined {
  return world.nodes.find((node) => node.id === id);
}

export function getSector(world: IndexWorld, id: SectorId): Sector | undefined {
  return world.sectors.find((sector) => sector.id === id);
}

export function nodesInSector(world: IndexWorld, id: SectorId) {
  return world.nodes.filter((node) => node.sectorId === id);
}

export function connectionsOf(world: IndexWorld, id: NodeId) {
  return world.connections.filter(
    (connection) => connection.from === id || connection.to === id,
  );
}

/** The nodes one connection away, each with the connection that links it. */
export function neighbours(world: IndexWorld, id: NodeId) {
  return connectionsOf(world, id).flatMap((connection) => {
    const otherId = connection.from === id ? connection.to : connection.from;
    const node = getNode(world, otherId);
    return node ? [{ node, connection }] : [];
  });
}

export function nodeForProject(world: IndexWorld, projectId: string) {
  return getNode(world, projectNodeId(projectId));
}

/* -------------------------------- validation ------------------------------- */

/**
 * Everything that must hold for a world to be usable. Returns the problems
 * found, so a test (or a developer) can read them all at once.
 */
export function validateWorld(
  world: IndexWorld,
  projects: readonly ProjectRecord[] = getProjects(),
): string[] {
  const problems: string[] = [];
  const unique = (label: string, ids: readonly string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) problems.push(`duplicate ${label} id: ${id}`);
      seen.add(id);
    }
  };
  unique(
    "sector",
    world.sectors.map((s) => s.id),
  );
  unique(
    "node",
    world.nodes.map((n) => n.id),
  );
  unique(
    "connection",
    world.connections.map((c) => c.id),
  );

  const sectorIds = new Set(world.sectors.map((s) => s.id));
  const nodeIds = new Set(world.nodes.map((n) => n.id));
  const inRange = (value: number) => value >= 0 && value <= 1;

  for (const node of world.nodes) {
    if (!sectorIds.has(node.sectorId)) {
      problems.push(`${node.id}: unknown sector ${node.sectorId}`);
    }
    if (!inRange(node.position.x) || !inRange(node.position.y)) {
      problems.push(`${node.id}: position is missing or outside 0..1`);
    }
    if (node.ref.kind === "project" && !getProject(node.ref.projectId)) {
      problems.push(`${node.id}: no registry project ${node.ref.projectId}`);
    }
  }
  for (const sector of world.sectors) {
    if (!inRange(sector.anchor.x) || !inRange(sector.anchor.y)) {
      problems.push(`${sector.id}: anchor outside 0..1`);
    }
  }
  for (const connection of world.connections) {
    for (const end of [connection.from, connection.to]) {
      if (!nodeIds.has(end)) {
        problems.push(`${connection.id}: unknown node ${end}`);
      }
    }
    if (connection.from === connection.to) {
      problems.push(`${connection.id}: connects a node to itself`);
    }
  }
  // Every project is reachable in the Index: it is a view, not a filter.
  for (const project of projects) {
    if (!nodeIds.has(projectNodeId(project.id))) {
      problems.push(`registry project ${project.id} has no node`);
    }
  }
  return problems;
}
