import type { ProjectRecord, RegistryId } from "@/data/registry/types";
import { getCaseStudy } from "@/features/projects/case-studies";
import { projectLabel } from "@/features/projects/portfolio";

/**
 * Locked Recruiter flagship order. Supersedes Master Context v2, section 7.5
 * (see Documentation/decisions/0001-recruiter-flagship-set.md).
 * Order is presentation; membership is registry truth (`maturity.flagship`).
 * Mystify, AquaVeda and DevLens are never part of the flagship tier.
 */
export const FLAGSHIP_SEQUENCE: readonly RegistryId[] = [
  "cybershield",
  "halotask",
  "stocksphere",
];

/**
 * The four projects Recruiter presents, in the brief's featured order (see
 * Documentation/decisions/0002-recruiter-featured-four.md). This is a
 * presentation list: it does not change the registry's flagship tier.
 */
export const RECRUITER_SEQUENCE: readonly RegistryId[] = [
  "aquaveda-v2",
  "halotask",
  "cybershield",
  "stocksphere",
];

export interface FlagshipCardModel {
  projectId: RegistryId;
  name: string;
  /** Engineering signal: the dominant element of the card. */
  engineeringIdentity: string;
  /** Registry `signal` or `capability`, falling back to `summary`. */
  description: string;
  /** One line only: "Built with X, Y and Z". */
  techLine: string | null;
  /** Subtle footer; never repeated in the body copy. */
  thesis: string | null;
  /** One plain-language sentence on what the project is. */
  product: string;
  /** The owner's part in a few words, or null where none is recorded. */
  role: string | null;
  /** A few technologies, for a card: "Next.js · React · Express +3". */
  stack: string | null;
}

/** The first few technologies on one short line, with how many were left out. */
export function formatCompactStack(
  technologies: readonly string[] | undefined,
  limit = 4,
): string | null {
  const items = (technologies ?? []).filter((item) => item.trim().length > 0);
  if (items.length === 0) return null;
  const shown = items.slice(0, limit).join(" · ");
  const rest = items.length - limit;
  return rest > 0 ? `${shown} +${rest}` : shown;
}

export function formatTechLine(
  technologies: readonly string[] | undefined,
): string | null {
  const items = (technologies ?? []).filter((item) => item.trim().length > 0);
  if (items.length === 0) return null;
  if (items.length === 1) return `Built with ${items[0]}`;

  const head = items.slice(0, -1).join(", ");
  return `Built with ${head} and ${items[items.length - 1]}`;
}

export function toFlagshipCardModel(project: ProjectRecord): FlagshipCardModel {
  return {
    projectId: project.id,
    name: projectLabel(project),
    engineeringIdentity: project.engineeringIdentity ?? project.name,
    description: project.signal ?? project.capability ?? project.summary,
    techLine: formatTechLine(project.technologies),
    thesis: project.thesis ?? null,
    // The same authored summary and role the Projects index cards show, so the
    // two never say different things about a project.
    product: getCaseStudy(project.id)?.summary ?? project.summary,
    role: getCaseStudy(project.id)?.role ?? null,
    stack: formatCompactStack(project.technologies),
  };
}

/** Cards in presentation order; an id missing from the registry is skipped. */
export function getRecruiterCardModels(
  projects: readonly ProjectRecord[],
): FlagshipCardModel[] {
  const byId = new Map(projects.map((project) => [project.id, project]));

  return RECRUITER_SEQUENCE.flatMap((id) => {
    const project = byId.get(id);
    return project ? [toFlagshipCardModel(project)] : [];
  });
}
