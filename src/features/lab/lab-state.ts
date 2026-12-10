import type { ProjectRecord, ProjectStatus } from "@/data/registry/types";

/**
 * How the Lab names the state of a piece of work. Every value is derived from
 * the registry's own `status` (plus its experiment classification); the Lab
 * never records progress of its own, so it cannot drift from the registry.
 */
export type LabState =
  "in-progress" | "implemented" | "deferred" | "planned" | "archived";

export const LAB_STATE_BY_STATUS: Readonly<Record<ProjectStatus, LabState>> = {
  ACTIVE: "in-progress",
  COMPLETED: "implemented",
  DORMANT: "deferred",
  PLANNED: "planned",
  ARCHIVED: "archived",
};

export const LAB_STATE_LABELS: Readonly<Record<LabState, string>> = {
  "in-progress": "In progress",
  implemented: "Implemented",
  deferred: "Deferred",
  planned: "Planned",
  archived: "Archived",
};

export function labStateOf(project: ProjectRecord): LabState {
  return LAB_STATE_BY_STATUS[project.status];
}

/**
 * Experimental is a classification, not a status: a project is experimental
 * only if the registry says so. Today no record does, and the Lab does not
 * guess from names or summaries. It only chooses the lane for unfinished work;
 * it never keeps finished work in the Lab (see isLabWork).
 */
export function isExperimental(project: ProjectRecord): boolean {
  return (
    project.category === "EXPERIMENT" ||
    project.type === "EXPERIMENTAL_PLATFORM"
  );
}

/**
 * The Lab lists unfinished work only: under way, paused, or planned. Completed
 * and archived work is never Lab work, whatever its classification: finished
 * work belongs to Projects, and a completed experiment is simply a completed
 * project. Either can still appear as context when it is part of a listed
 * project's lineage.
 */
export function isLabWork(project: ProjectRecord): boolean {
  const state = labStateOf(project);
  return state !== "implemented" && state !== "archived";
}

export type LabLaneId = "in-progress" | "experimental" | "deferred" | "planned";

export interface LabLaneSpec {
  id: LabLaneId;
  title: string;
  /** What the lane means, in words a visitor can read. */
  description: string;
  /** The exact registry rule behind the lane. Shown in Engineer. */
  rule: string;
  /** Shown instead of a silent omission when nothing qualifies. */
  emptyMessage: string;
}

/** Reading order. An unfinished experiment appears once, in Experimental. */
export const LAB_LANES: readonly LabLaneSpec[] = [
  {
    id: "in-progress",
    title: "In progress",
    description: "Registry status Active. Work is under way and not finished.",
    rule: "status = ACTIVE, not classified experimental",
    emptyMessage: "No project currently has registry status Active.",
  },
  {
    id: "experimental",
    title: "Experimental",
    description:
      "Unfinished work the registry classifies as an experiment. Its status is shown on each entry.",
    rule: "category = EXPERIMENT or type = EXPERIMENTAL_PLATFORM, and status is not COMPLETED or ARCHIVED",
    emptyMessage:
      "No unfinished project in the registry is classified as experimental.",
  },
  {
    id: "deferred",
    title: "Deferred",
    description:
      "Registry status Dormant. Paused, with the recorded revival condition where there is one.",
    rule: "status = DORMANT, not classified experimental",
    emptyMessage:
      "Nothing is deferred: no project has registry status Dormant.",
  },
  {
    id: "planned",
    title: "Planned",
    description:
      "Registry status Planned. Intended work that is not yet in progress.",
    rule: "status = PLANNED, not classified experimental",
    emptyMessage: "No project currently has registry status Planned.",
  },
];

export function laneOf(project: ProjectRecord): LabLaneId | null {
  if (!isLabWork(project)) return null;
  if (isExperimental(project)) return "experimental";

  switch (labStateOf(project)) {
    case "in-progress":
      return "in-progress";
    case "deferred":
      return "deferred";
    case "planned":
      return "planned";
    default:
      return null;
  }
}
