import type { ProjectType } from "@/data/registry/types";
import type {
  IndexNode,
  Position,
  Sector,
} from "@/features/observatory-index/types";

/**
 * The hand-authored part of the world: sectors, where things sit, and which
 * tools appear as nodes. Everything else is derived from the registry and the
 * Engine Room's investigations in `world.ts`.
 *
 * Sectors group projects by their registry `type`, the same "kind" the Explorer
 * filters use. They are areas of the Index, not fiction: no sector has a
 * backstory, and none is claimed to be anything beyond that grouping.
 */
export const SECTORS: readonly Sector[] = [
  {
    id: "applications",
    name: "Applications",
    summary: "Projects the registry records as applications.",
    type: "ARCHIVE",
    accessibility: "OPEN",
    anchor: { x: 0.2, y: 0.05 },
  },
  {
    id: "systems",
    name: "Systems",
    summary: "Projects the registry records as systems.",
    type: "ARCHIVE",
    accessibility: "OPEN",
    anchor: { x: 0.6, y: 0.04 },
  },
  {
    id: "libraries",
    name: "Libraries",
    summary: "Projects the registry records as libraries.",
    type: "ARCHIVE",
    accessibility: "OPEN",
    anchor: { x: 0.6, y: 0.64 },
  },
  {
    id: "experiments",
    name: "Experiments",
    summary: "Projects the registry records as experimental platforms.",
    type: "RESEARCH",
    accessibility: "OPEN",
    anchor: { x: 0.38, y: 0.54 },
  },
  {
    id: "engineering",
    name: "Engineering",
    summary: "Where the Observatory's own engineering tools sit.",
    type: "ENGINE",
    accessibility: "OPEN",
    anchor: { x: 0.88, y: 0.18 },
  },
];

/** Every registry project type must land in a sector. */
export const SECTOR_FOR_PROJECT_TYPE: Readonly<Record<ProjectType, string>> = {
  APPLICATION: "applications",
  SYSTEM: "systems",
  LIBRARY: "libraries",
  EXPERIMENTAL_PLATFORM: "experiments",
};

/**
 * Where each node sits. A presentation hint for the spatial view: the world is
 * valid without it being pretty, and a node with no entry here is reported by
 * `validateWorld`.
 */
export const POSITIONS: Readonly<Record<string, Position>> = {
  "project:cybershield": { x: 0.14, y: 0.22 },
  "project:halotask": { x: 0.28, y: 0.14 },
  "project:aquaveda-v0": { x: 0.1, y: 0.46 },
  "project:aquaveda-v2": { x: 0.3, y: 0.4 },
  "project:shopstock": { x: 0.17, y: 0.76 },
  "project:sweety": { x: 0.36, y: 0.7 },
  "project:good-finds": { x: 0.085, y: 0.9 },
  "project:word-wizards": { x: 0.31, y: 0.9 },
  "project:stocksphere": { x: 0.6, y: 0.14 },
  "project:aquaveda-v1": { x: 0.54, y: 0.46 },
  "project:mystify": { x: 0.82, y: 0.55 },
  "project:devlens": { x: 0.62, y: 0.76 },
  "feature:engine-room": { x: 0.88, y: 0.36 },
};

/**
 * Observatory tools that appear in the Index as nodes. A tool earns a node by
 * having a relationship to show, not by being an app: the Engine Room does
 * (its investigations), the Terminal, Lab and Credentials do not yet.
 */
export const FEATURE_NODES: readonly Pick<
  IndexNode,
  "id" | "sectorId" | "ref"
>[] = [
  {
    id: "feature:engine-room",
    sectorId: "engineering",
    ref: { kind: "feature", appId: "engine-room" },
  },
];
