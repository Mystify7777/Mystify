import type { ProjectRecord, RegistryId } from "@/data/registry/types";

/**
 * Locked Recruiter flagship order (Master Context v2, section 7.5).
 * Order is presentation; membership is registry truth (`maturity.flagship`).
 * StockSphere, AquaVeda and DevLens are never promoted into this sequence.
 */
export const FLAGSHIP_SEQUENCE: readonly RegistryId[] = [
  "mystify",
  "cybershield",
  "halotask",
];

/** The Observatory card is a special treatment of the same card, not a new renderer. */
export const OBSERVATORY_CARD_ID: RegistryId = "mystify";
export const OBSERVATORY_CARD_LABEL = "The system you're currently exploring";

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
  specialLabel: string | null;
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
    name: project.name,
    engineeringIdentity: project.engineeringIdentity ?? project.name,
    description: project.signal ?? project.capability ?? project.summary,
    techLine: formatTechLine(project.technologies),
    thesis: project.thesis ?? null,
    specialLabel:
      project.id === OBSERVATORY_CARD_ID ? OBSERVATORY_CARD_LABEL : null,
  };
}

/**
 * Returns the flagship cards in locked order. A project appears only if the
 * registry marks it flagship AND it belongs to the locked sequence, so a
 * stray flag in the data can never silently grow the Recruiter grid.
 */
export function getFlagshipCardModels(
  flagshipProjects: readonly ProjectRecord[],
): FlagshipCardModel[] {
  const byId = new Map(
    flagshipProjects.map((project) => [project.id, project]),
  );

  return FLAGSHIP_SEQUENCE.flatMap((id) => {
    const project = byId.get(id);
    return project ? [toFlagshipCardModel(project)] : [];
  });
}
