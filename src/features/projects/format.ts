import type {
  ConstraintType,
  DeploymentEnvironment,
  DeploymentPlatform,
  ProjectStatus,
  ProjectType,
  TradeoffStatus,
  TradeoffValueType,
} from "@/data/registry/types";

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  APPLICATION: "Application",
  SYSTEM: "System",
  LIBRARY: "Library",
  EXPERIMENTAL_PLATFORM: "Experimental platform",
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNED: "Planned",
  ACTIVE: "Active",
  DORMANT: "Dormant",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
};

export const PLATFORM_LABELS: Record<DeploymentPlatform, string> = {
  RENDER: "Render",
  VERCEL: "Vercel",
  NETLIFY: "Netlify",
  SELF_HOSTED: "Self-hosted",
  NONE: "No platform",
};

export const ENVIRONMENT_LABELS: Record<DeploymentEnvironment, string> = {
  PRODUCTION: "Production",
  STAGING: "Staging",
  DEVELOPMENT: "Development",
};

export const CONSTRAINT_TYPE_LABELS: Record<ConstraintType, string> = {
  PLATFORM: "Platform",
  TIME: "Time",
  KNOWLEDGE: "Knowledge",
  LEGAL: "Legal",
  RESOURCE: "Resource",
  TECHNICAL: "Technical",
};

export const VALUE_LABELS: Record<TradeoffValueType, string> = {
  PERFORMANCE: "performance",
  SIMPLICITY: "simplicity",
  COST: "cost",
  FLEXIBILITY: "flexibility",
  MAINTAINABILITY: "maintainability",
  RELIABILITY: "reliability",
};

export const TRADEOFF_STATUS_LABELS: Record<TradeoffStatus, string> = {
  ACCEPTED: "Accepted",
  REVISITING: "Revisiting",
  SUPERSEDED: "Superseded",
  VALIDATED: "Validated",
};

/**
 * Deterministic date text (no locale or timezone), so server and client
 * render identically. Non-ISO input is shown as recorded.
 */
export function formatDate(value: string): string {
  return /^\\d{4}-\\d{2}-\\d{2}/.test(value) ? value.slice(0, 10) : value;
}

export function pluralize(count: number, singular: string, plural?: string) {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}
