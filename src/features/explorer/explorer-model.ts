import type {
  ProjectRecord,
  ProjectStatus,
  ProjectType,
} from "@/data/registry/types";
import {
  buildEvolutionChain,
  type EvolutionNode,
} from "@/features/projects/evolution";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
} from "@/features/projects/format";
import {
  describeDeployment,
  projectLabel,
} from "@/features/projects/portfolio";
import type { ProjectViewSources } from "@/features/projects/sources";

/**
 * Explorer's discovery model. Everything here is derived from registry facts:
 * nothing is invented, so a project with no recorded technologies simply has
 * none, and a relationship exists only when the data states or implies it.
 */

/** Two projects are "related by technology" only when they overlap this much. */
export const MIN_SHARED_TECHNOLOGIES = 2;

type EvolutionSource = Pick<ProjectViewSources, "getProject">;

export interface ExplorerProject {
  id: string;
  /** "AquaVeda v1" for versioned projects. */
  label: string;
  versionLabel: string | null;
  summary: string;
  entryQuestion: string | null;
  engineeringIdentity: string | null;
  thesis: string | null;
  type: ProjectType;
  typeLabel: string;
  status: ProjectStatus;
  statusLabel: string;
  /** Stated only as recorded; never "live" unless the registry says so. */
  deployment: string;
  technologies: string[];
  /** Resolvable version chain (oldest first), or null if it never evolved. */
  evolution: EvolutionNode[] | null;
}

export interface ExplorerFilters {
  query: string;
  /** OR within the dimension: a project has exactly one type. */
  types: ProjectType[];
  /** OR within the dimension: a project has exactly one status. */
  statuses: ProjectStatus[];
  /** Normalized technology keys. AND: each selection narrows the result. */
  technologies: string[];
  evolvedOnly: boolean;
}

export const EMPTY_FILTERS: ExplorerFilters = Object.freeze({
  query: "",
  types: [],
  statuses: [],
  technologies: [],
  evolvedOnly: false,
}) as ExplorerFilters;

export interface FacetOption<T extends string = string> {
  value: T;
  label: string;
  /** Projects that would match if this option were chosen (given other filters). */
  count: number;
  selected: boolean;
}

export interface ExplorerFacets {
  types: FacetOption<ProjectType>[];
  statuses: FacetOption<ProjectStatus>[];
  technologies: FacetOption[];
  evolved: { count: number; selected: boolean };
}

export interface RelatedProject {
  id: string;
  label: string;
  statusLabel: string;
  sharedTechnologies: string[];
}

export interface RelatedModel {
  /** Version history, when the registry links this project to others. */
  evolution: EvolutionNode[] | null;
  /** Other projects sharing at least MIN_SHARED_TECHNOLOGIES, strongest first. */
  sharedTechnology: RelatedProject[];
}

const TYPE_ORDER: readonly ProjectType[] = [
  "APPLICATION",
  "SYSTEM",
  "LIBRARY",
  "EXPERIMENTAL_PLATFORM",
];
const STATUS_ORDER: readonly ProjectStatus[] = [
  "ACTIVE",
  "COMPLETED",
  "PLANNED",
  "DORMANT",
  "ARCHIVED",
];

export const techKey = (technology: string) => technology.trim().toLowerCase();

function uniqueTechnologies(technologies: readonly string[] | undefined) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const technology of technologies ?? []) {
    const key = techKey(technology);
    if (key === "" || seen.has(key)) continue;
    seen.add(key);
    result.push(technology.trim());
  }
  return result;
}

export function buildExplorerProjects(
  projects: readonly ProjectRecord[],
  sources: EvolutionSource,
): ExplorerProject[] {
  return projects.map((project) => ({
    id: project.id,
    label: projectLabel(project),
    versionLabel: project.version === undefined ? null : `v${project.version}`,
    summary: project.summary,
    entryQuestion: project.entryQuestion ?? null,
    engineeringIdentity: project.engineeringIdentity ?? null,
    thesis: project.thesis ?? null,
    type: project.type,
    typeLabel: PROJECT_TYPE_LABELS[project.type],
    status: project.status,
    statusLabel: PROJECT_STATUS_LABELS[project.status],
    deployment: describeDeployment(project),
    technologies: uniqueTechnologies(project.technologies),
    evolution: buildEvolutionChain(project, sources),
  }));
}

function matchesQuery(project: ExplorerProject, query: string): boolean {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = [
    project.label,
    project.summary,
    project.entryQuestion,
    project.engineeringIdentity,
    project.thesis,
    project.typeLabel,
    project.statusLabel,
    ...project.technologies,
  ]
    .filter((part): part is string => Boolean(part))
    .join(" ")
    .toLowerCase();

  return tokens.every((token) => haystack.includes(token));
}

export function filterProjects(
  projects: readonly ExplorerProject[],
  filters: ExplorerFilters,
): ExplorerProject[] {
  return projects.filter((project) => {
    if (!matchesQuery(project, filters.query)) return false;
    if (filters.types.length > 0 && !filters.types.includes(project.type)) {
      return false;
    }
    if (
      filters.statuses.length > 0 &&
      !filters.statuses.includes(project.status)
    ) {
      return false;
    }
    if (filters.evolvedOnly && project.evolution === null) return false;

    if (filters.technologies.length > 0) {
      const keys = new Set(project.technologies.map(techKey));
      if (!filters.technologies.every((key) => keys.has(key))) return false;
    }
    return true;
  });
}

export function hasActiveFilters(filters: ExplorerFilters): boolean {
  return (
    filters.query.trim() !== "" ||
    filters.types.length > 0 ||
    filters.statuses.length > 0 ||
    filters.technologies.length > 0 ||
    filters.evolvedOnly
  );
}

/**
 * Options come only from values that exist in the data (an absent type is not
 * offered). Each count answers "how many would I get if I picked this?", so a
 * zero-count option can be disabled instead of leading to an empty page.
 */
export function buildFacets(
  projects: readonly ExplorerProject[],
  filters: ExplorerFilters,
): ExplorerFacets {
  const count = (next: ExplorerFilters) =>
    filterProjects(projects, next).length;

  const presentTypes = new Set(projects.map((project) => project.type));
  const presentStatuses = new Set(projects.map((project) => project.status));

  const types = TYPE_ORDER.filter((type) => presentTypes.has(type)).map(
    (type) => ({
      value: type,
      label: PROJECT_TYPE_LABELS[type],
      count: count({ ...filters, types: [type] }),
      selected: filters.types.includes(type),
    }),
  );

  const statuses = STATUS_ORDER.filter((status) =>
    presentStatuses.has(status),
  ).map((status) => ({
    value: status,
    label: PROJECT_STATUS_LABELS[status],
    count: count({ ...filters, statuses: [status] }),
    selected: filters.statuses.includes(status),
  }));

  // First spelling wins as the display label; keys are case-insensitive.
  const labels = new Map<string, string>();
  const usage = new Map<string, number>();
  for (const project of projects) {
    for (const technology of project.technologies) {
      const key = techKey(technology);
      if (!labels.has(key)) labels.set(key, technology);
      usage.set(key, (usage.get(key) ?? 0) + 1);
    }
  }

  const currentCount = count(filters);
  const technologies = [...labels.entries()]
    .sort(
      ([keyA, labelA], [keyB, labelB]) =>
        (usage.get(keyB) ?? 0) - (usage.get(keyA) ?? 0) ||
        labelA.localeCompare(labelB) ||
        keyA.localeCompare(keyB),
    )
    .map(([key, label]) => {
      const selected = filters.technologies.includes(key);
      return {
        value: key,
        label,
        selected,
        count: selected
          ? currentCount
          : count({ ...filters, technologies: [...filters.technologies, key] }),
      };
    });

  return {
    types,
    statuses,
    technologies,
    evolved: {
      count: count({ ...filters, evolvedOnly: true }),
      selected: filters.evolvedOnly,
    },
  };
}

export function toggleValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

/**
 * Related projects come from two recorded facts only: the registry's version
 * links, and a real overlap in listed technologies. Version-chain members are
 * not repeated as technology matches. Technology overlap says nothing about
 * architecture, so callers must present it as exactly that.
 */
export function buildRelated(
  project: ExplorerProject,
  projects: readonly ExplorerProject[],
): RelatedModel {
  const chainIds = new Set(project.evolution?.map((node) => node.id) ?? []);
  const mine = new Map(project.technologies.map((t) => [techKey(t), t]));

  const sharedTechnology = projects
    .filter((other) => other.id !== project.id && !chainIds.has(other.id))
    .map((other) => ({
      id: other.id,
      label: other.label,
      statusLabel: other.statusLabel,
      sharedTechnologies: other.technologies
        .filter((technology) => mine.has(techKey(technology)))
        .map((technology) => mine.get(techKey(technology)) as string),
    }))
    .filter(
      (related) => related.sharedTechnologies.length >= MIN_SHARED_TECHNOLOGIES,
    )
    // Array.sort is stable, so ties keep registry order.
    .sort((a, b) => b.sharedTechnologies.length - a.sharedTechnologies.length);

  return { evolution: project.evolution, sharedTechnology };
}

export const BROWSE_MODES = [
  { value: "all", label: "All projects" },
  { value: "type", label: "Kind" },
  { value: "technology", label: "Technology" },
  { value: "evolution", label: "Version history" },
] as const;
export type BrowseMode = (typeof BROWSE_MODES)[number]["value"];

export interface ProjectGroup {
  key: string;
  /** Null for the flat list, which needs no heading. */
  label: string | null;
  projects: ExplorerProject[];
}

/**
 * Arranges already-filtered results. A project appears under every technology it
 * lists; version groups hold one recorded chain each, oldest first.
 */
export function groupProjects(
  results: readonly ExplorerProject[],
  mode: BrowseMode,
): ProjectGroup[] {
  if (mode === "all")
    return [{ key: "all", label: null, projects: [...results] }];

  const groups = new Map<string, ProjectGroup>();
  const add = (key: string, label: string, project: ExplorerProject) => {
    const group = groups.get(key) ?? { key, label, projects: [] };
    group.projects.push(project);
    groups.set(key, group);
  };

  for (const project of results) {
    if (mode === "type") add(project.type, project.typeLabel, project);
    else if (mode === "technology") {
      for (const technology of project.technologies)
        add(techKey(technology), technology, project);
      if (project.technologies.length === 0)
        add("", "No technologies recorded", project);
    } else if (project.evolution) {
      const [first] = project.evolution;
      add(
        first.id,
        `${first.name}: ${project.evolution.length} recorded versions`,
        project,
      );
    }
  }

  const list = [...groups.values()];
  if (mode === "evolution") {
    for (const group of list) {
      const order = group.projects[0].evolution!.map((node) => node.id);
      group.projects.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    }
  }
  if (mode === "technology") {
    // Most used first; the unrecorded group always last.
    list.sort(
      (a, b) =>
        Number(a.key === "") - Number(b.key === "") ||
        b.projects.length - a.projects.length ||
        a.label!.localeCompare(b.label!),
    );
  }
  return list;
}
