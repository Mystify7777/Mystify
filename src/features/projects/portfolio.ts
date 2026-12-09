import type { ProjectRecord } from "@/data/registry/types";
import {
  ENVIRONMENT_LABELS,
  PLATFORM_LABELS,
} from "@/features/projects/format";

/**
 * The locked portfolio taxonomy (Master Context 4.1). No other categories
 * exist; a project that fits none is shown ungrouped rather than given a
 * new label.
 */
export type PortfolioTier =
  "flagship" | "featured" | "evolution" | "development";

export const TIER_ORDER: readonly PortfolioTier[] = [
  "flagship",
  "featured",
  "evolution",
  "development",
];

export const TIER_LABELS: Readonly<Record<PortfolioTier, string>> = {
  flagship: "Flagship",
  featured: "Featured",
  evolution: "Evolution",
  development: "Active development",
};

/**
 * Derives a project's tier from registry facts, never from its name.
 * Precedence is fixed so a project can only ever sit in one tier:
 * flagship, then featured, then evolution (it belongs to a version chain),
 * then active development.
 */
export function getPortfolioTier(project: ProjectRecord): PortfolioTier | null {
  const maturity = project.maturity;

  if (maturity?.flagship) return "flagship";
  if (maturity?.featured) return "featured";
  if (
    project.version !== undefined ||
    project.predecessor ||
    project.successor
  ) {
    return "evolution";
  }
  if (maturity?.inDevelopment) return "development";
  return null;
}

/** "AquaVeda v1", or just the name for unversioned projects. */
export function projectLabel(project: ProjectRecord): string {
  return project.version === undefined
    ? project.name
    : `${project.name} v${project.version}`;
}

/**
 * Presence is stated only as recorded. A project with no deployment record is
 * never described as deployed or live.
 */
export function describeDeployment(project: ProjectRecord): string {
  const { deployment } = project;
  return deployment
    ? `${PLATFORM_LABELS[deployment.platform]} · ${
        ENVIRONMENT_LABELS[deployment.environment]
      }`
    : "No deployment recorded";
}
