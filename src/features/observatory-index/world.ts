import { appRegistry } from "@/components/shell/apps/app-registry";
import { getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import { INVESTIGATIONS } from "@/features/engineer/engine-room/investigation/registry";
import {
  buildExplorerProjects,
  buildRelated,
  MIN_SHARED_TECHNOLOGIES,
  techKey,
} from "@/features/explorer/explorer-model";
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

export const projectNodeId = (projectId: string): NodeId =>
  `project:${projectId}`;

/**
 * Everything the world is built from. Nothing else is read, so a test can
 * supply a small made-up registry and get a world from only that.
 */
export interface WorldSources {
  projects: readonly ProjectRecord[];
  appIds: ReadonlySet<string>;
  investigations: readonly { id: string; projectId: string }[];
}

const DEFAULT_SOURCES = (): WorldSources => ({
  projects: getProjects(),
  appIds: new Set(appRegistry.all().map((app) => app.id)),
  investigations: INVESTIGATIONS,
});

/** Freezes an object and everything inside it. */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

const MISSING_POSITION = { x: NaN, y: NaN };

/**
 * Builds the world from the sources. Projects become nodes, version links and
 * technology overlaps become connections, and both come from the same code the
 * Explorer uses, so the two can never disagree about what is related. The
 * result is frozen all the way down: it is read-only for good.
 */
export function buildWorld(
  sources: WorldSources = DEFAULT_SOURCES(),
): IndexWorld {
  const projectNodes: IndexNode[] = sources.projects.map((project) => ({
    id: projectNodeId(project.id),
    sectorId: SECTOR_FOR_PROJECT_TYPE[project.type],
    ref: { kind: "project", projectId: project.id },
    position: POSITIONS[projectNodeId(project.id)] ?? MISSING_POSITION,
  }));
  const featureNodes: IndexNode[] = FEATURE_NODES.filter(
    (node) => node.ref.kind !== "feature" || sources.appIds.has(node.ref.appId),
  ).map((node) => ({
    ...node,
    position: POSITIONS[node.id] ?? MISSING_POSITION,
  }));
  const nodes = [...projectNodes, ...featureNodes];

  // Only sectors that hold something are part of the world.
  const inhabited = new Set(nodes.map((node) => node.sectorId));
  const sectors: Sector[] = SECTORS.filter((sector) =>
    inhabited.has(sector.id),
  );

  const byId = new Map(
    sources.projects.map((project) => [project.id, project]),
  );
  const explorer = buildExplorerProjects(sources.projects, {
    getProject: (id) => byId.get(id),
  });
  const connections: Connection[] = [];
  const seenTechnology = new Set<string>();

  for (const project of explorer) {
    const record = byId.get(project.id);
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
  for (const item of sources.investigations) {
    const to = projectNodeId(item.projectId);
    if (nodeIds.has("feature:engine-room") && nodeIds.has(to)) {
      connections.push({
        id: `investigates:engine-room:${item.id}`,
        kind: "investigates",
        from: "feature:engine-room",
        to,
        basis: { type: "investigation", investigationId: item.id },
      });
    }
  }

  return deepFreeze({ sectors, nodes, connections });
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

const BASIS_FOR_KIND: Record<Connection["kind"], Connection["basis"]["type"]> =
  {
    version: "registry-version",
    technology: "shared-technologies",
    investigates: "investigation",
  };

/**
 * Everything that must hold for a world to be usable, checked against the
 * sources it claims to rest on, so a malformed world is caught as well as one
 * the builder would never produce. Returns every problem found, so a test or a
 * developer reads them all at once.
 */
export function validateWorld(
  world: IndexWorld,
  sources: WorldSources = DEFAULT_SOURCES(),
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

  const projects = new Map(sources.projects.map((p) => [p.id, p]));
  const sectorIds = new Set(world.sectors.map((s) => s.id));
  const nodeById = new Map(world.nodes.map((n) => [n.id, n]));
  const inRange = (value: number) => value >= 0 && value <= 1;

  for (const sector of world.sectors) {
    if (!inRange(sector.anchor.x) || !inRange(sector.anchor.y)) {
      problems.push(`${sector.id}: anchor outside 0..1`);
    }
    if (!world.nodes.some((node) => node.sectorId === sector.id)) {
      problems.push(`${sector.id}: sector holds no nodes`);
    }
  }

  for (const node of world.nodes) {
    if (!sectorIds.has(node.sectorId)) {
      problems.push(`${node.id}: unknown sector ${node.sectorId}`);
    }
    if (!inRange(node.position.x) || !inRange(node.position.y)) {
      problems.push(`${node.id}: position is missing or outside 0..1`);
    }
    if (node.ref.kind === "project") {
      const project = projects.get(node.ref.projectId);
      if (!project) {
        problems.push(`${node.id}: no registry project ${node.ref.projectId}`);
      } else if (node.sectorId !== SECTOR_FOR_PROJECT_TYPE[project.type]) {
        problems.push(
          `${node.id}: sector ${node.sectorId} does not match its type ${project.type}`,
        );
      }
    } else if (!sources.appIds.has(node.ref.appId)) {
      problems.push(`${node.id}: no app ${node.ref.appId}`);
    }
  }

  // Every project is reachable in the Index: it is a view, not a filter.
  for (const project of sources.projects) {
    if (!nodeById.has(projectNodeId(project.id))) {
      problems.push(`registry project ${project.id} has no node`);
    }
  }

  for (const connection of world.connections) {
    const label = connection.id;
    const from = nodeById.get(connection.from);
    const to = nodeById.get(connection.to);
    if (!from) problems.push(`${label}: unknown node ${connection.from}`);
    if (!to) problems.push(`${label}: unknown node ${connection.to}`);
    if (connection.from === connection.to) {
      problems.push(`${label}: connects a node to itself`);
    }
    if (connection.basis.type !== BASIS_FOR_KIND[connection.kind]) {
      problems.push(
        `${label}: a ${connection.kind} connection cannot rest on ${connection.basis.type}`,
      );
    }
    if (!from || !to) continue;

    const a =
      from.ref.kind === "project"
        ? projects.get(from.ref.projectId)
        : undefined;
    const b =
      to.ref.kind === "project" ? projects.get(to.ref.projectId) : undefined;

    if (
      connection.kind === "version" &&
      connection.basis.type === "registry-version"
    ) {
      if (!a || !b || a.successor !== b.id) {
        problems.push(
          `${label}: the registry does not make ${connection.to} the successor of ${connection.from}`,
        );
      }
    }
    if (
      connection.kind === "technology" &&
      connection.basis.type === "shared-technologies"
    ) {
      const held = (project: ProjectRecord | undefined) =>
        new Set((project?.technologies ?? []).map(techKey));
      const [mineA, mineB] = [held(a), held(b)];
      const { technologies } = connection.basis;
      if (!a || !b) {
        problems.push(`${label}: both ends must be projects`);
      } else if (technologies.length < MIN_SHARED_TECHNOLOGIES) {
        problems.push(
          `${label}: fewer than ${MIN_SHARED_TECHNOLOGIES} shared technologies`,
        );
      } else if (
        technologies.some(
          (t) => !mineA.has(techKey(t)) || !mineB.has(techKey(t)),
        )
      ) {
        problems.push(
          `${label}: lists a technology not shared by both projects`,
        );
      }
    }
    if (
      connection.kind === "investigates" &&
      connection.basis.type === "investigation"
    ) {
      const { investigationId } = connection.basis;
      const found = sources.investigations.find(
        (item) => item.id === investigationId,
      );
      if (from.ref.kind !== "feature" || !b) {
        problems.push(`${label}: an investigation links a tool to a project`);
      } else if (
        !found ||
        found.projectId !== (to.ref.kind === "project" ? to.ref.projectId : "")
      ) {
        problems.push(
          `${label}: no investigation ${investigationId} of ${connection.to}`,
        );
      }
    }
  }
  return problems;
}
