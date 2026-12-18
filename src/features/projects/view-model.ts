import {
  getDecisionEvidence,
  type EvidenceLink,
} from "@/features/projects/case-studies";
import type {
  ConstraintRecord,
  ObservationRecord,
  ProjectRecord,
  ProjectRepository,
  TradeoffRecord,
} from "@/data/registry/types";
import type { ObservatoryMode } from "@/state/use-observatory-store";
import { MODE_DEPTH, type ModeDepth } from "@/features/projects/depth";
import {
  buildEvolutionChain,
  type EvolutionNode,
} from "@/features/projects/evolution";
import {
  CONSTRAINT_TYPE_LABELS,
  ENVIRONMENT_LABELS,
  PLATFORM_LABELS,
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
  TRADEOFF_STATUS_LABELS,
  VALUE_LABELS,
  formatDate,
  pluralize,
} from "@/features/projects/format";
import {
  registrySources,
  type ProjectViewSources,
} from "@/features/projects/sources";
import {
  applyLens,
  buildVisualizationGraph,
  type ProjectVisualization,
} from "@/features/projects/visualization";

export interface Fact {
  label: string;
  value: string;
}

export interface ProjectHeader {
  name: string;
  versionLabel: string | null;
  summary: string;
  statusLabel: string;
  statusDetail: string | null;
}

/** The locked opening chain. Any step the registry lacks is simply absent. */
export interface ProjectOpening {
  entryQuestion: string | null;
  thesis: string | null;
  engineeringIdentity: string | null;
  capability: string | null;
}

interface LayerBase {
  id: string;
  number: number;
  title: string;
  /** One-line status shown in the layer header, even when collapsed. */
  summary: string;
  /** Present when the layer has nothing to show. Defined honest empty state. */
  emptyMessage: string | null;
}

export interface ArchitectureLayer extends LayerBase {
  kind: "architecture";
  facts: Fact[];
}

export interface DecisionItem {
  identifier: string | null;
  name: string;
  summary: string;
  gained: string;
  sacrificed: string;
  statusLabel: string | null;
  rationale: string | null;
  /** Where to check the decision. Resolved here so no record ID is exposed. */
  sources: EvidenceLink[];
}

export interface DecisionsLayer extends LayerBase {
  kind: "decisions";
  items: DecisionItem[];
  hiddenCount: number;
}

export interface ConstraintItem {
  identifier: string | null;
  name: string;
  summary: string;
  typeLabel: string;
  fields: Fact[];
}

export interface ConstraintsLayer extends LayerBase {
  kind: "constraints";
  items: ConstraintItem[];
  hiddenCount: number;
}

export interface ObservationItem {
  identifier: string | null;
  typeLabel: string;
  date: string;
  scope: string | null;
  observer: string | null;
  provenance: string | null;
  metadataKeys: string[];
}

export interface EvidenceLayer extends LayerBase {
  kind: "evidence";
  deployment: { summary: string; url: string | null; facts: Fact[] } | null;
  repository: { label: string; url: string | null; facts: Fact[] } | null;
  links: { label: string; url: string }[];
  technologies: string[];
  observations: {
    depth: ModeDepth["evidence"]["observations"];
    count: number;
    items: ObservationItem[];
  };
}

export interface EvolutionLayer extends LayerBase {
  kind: "evolution";
  nodes: (Omit<EvolutionNode, "summary"> & { summary: string | null })[];
}

export type ProjectLayer =
  | ArchitectureLayer
  | DecisionsLayer
  | ConstraintsLayer
  | EvidenceLayer
  | EvolutionLayer;

export interface ProjectViewModel {
  projectId: string;
  mode: ObservatoryMode;
  header: ProjectHeader;
  opening: ProjectOpening;
  visualization: ProjectVisualization;
  layers: ProjectLayer[];
}

export const EMPTY_MESSAGES = {
  decisions:
    "No engineering decisions have been recorded for this project yet.",
  constraints: "No constraints have been recorded for this project yet.",
  evidence:
    "No deployment, technology or observation evidence has been recorded for this project yet.",
} as const;

const fact = (label: string, value: string | undefined | null): Fact[] =>
  value ? [{ label, value }] : [];

/** Registry URLs are trusted data, but only web links are ever rendered. */
export function safeUrl(value: string | undefined): string | null {
  return value && /^https?:\/\//i.test(value) ? value : null;
}

/** A public repository URL, only where the registry holds enough to build it. */
export function repositoryUrl(repository: ProjectRepository): string | null {
  return repository.host === "GITHUB" && repository.owner && repository.repo
    ? `https://github.com/${repository.owner}/${repository.repo}`
    : null;
}

const humanize = (value: string) => {
  const spaced = value.replace(/[_-]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

function statusDetail(project: ProjectRecord): string | null {
  const parts: string[] = [];

  switch (project.status) {
    case "ACTIVE":
      if (project.lastActivityAt)
        parts.push(`Last activity ${formatDate(project.lastActivityAt)}`);
      break;
    case "DORMANT":
      if (project.dormantSince)
        parts.push(`Dormant since ${formatDate(project.dormantSince)}`);
      if (project.revivalCondition)
        parts.push(`Revival: ${project.revivalCondition}`);
      break;
    case "COMPLETED":
      if (project.completedAt)
        parts.push(`Completed ${formatDate(project.completedAt)}`);
      break;
    case "ARCHIVED":
      if (project.archivedAt)
        parts.push(`Archived ${formatDate(project.archivedAt)}`);
      if (project.archiveReason) parts.push(`Reason: ${project.archiveReason}`);
      break;
  }

  return parts.length > 0 ? parts.join(" · ") : null;
}

function buildArchitecture(
  project: ProjectRecord,
  depth: ModeDepth,
): ArchitectureLayer {
  const facts: Fact[] = [
    { label: "Category", value: PROJECT_TYPE_LABELS[project.type] },
    ...fact("Interface", project.uiSurface),
    ...fact("Consumers", project.consumers?.join(", ")),
    ...fact("API surface", project.apiSurface),
    ...fact("Package manager", project.packageManager),
    ...fact("Investigation scope", project.investigationScope),
  ];

  if (depth.anatomy) {
    facts.push(
      { label: "Registry id", value: project.id },
      { label: "Type code", value: project.type },
    );
  }

  return {
    kind: "architecture",
    id: "architecture",
    number: 1,
    title: "Architecture",
    summary: PROJECT_TYPE_LABELS[project.type],
    emptyMessage: null,
    facts,
  };
}

// Some registry rationales end in "Source(s): <url>; <url>". Those are links,
// not reasoning, so they are shown with the decision's other sources.
const SOURCE_TAIL = /\s*Sources?:\s+((?:https?:\/\/[^\s;]+;?\s*)+)$/;

/** The same file at another commit counts as the same source. */
const sourceKey = (url: string) => url.replace(/\/blob\/[^/]+\//, "/blob/*/");

function sourceFromUrl(url: string): EvidenceLink {
  const name = url.split("/").pop() ?? url;
  if (/\/pull\/\d+$/.test(url)) return { label: `#${name}`, url, kind: "pr" };
  return {
    label: name,
    url,
    kind: url.includes("/stories/") ? "story" : "source",
  };
}

function reasoning(
  recorded: string | null,
  curated: readonly EvidenceLink[],
): { rationale: string | null; sources: EvidenceLink[] } {
  const tail = recorded?.match(SOURCE_TAIL);
  if (!recorded || !tail) return { rationale: recorded, sources: [...curated] };

  const seen = new Set(curated.map((link) => sourceKey(link.url)));
  const extra = (tail[1]?.match(/https?:\/\/[^\s;]+/g) ?? []).filter(
    (url) => !seen.has(sourceKey(url)),
  );
  return {
    rationale: recorded.slice(0, tail.index).trim() || null,
    sources: [...curated, ...extra.map(sourceFromUrl)],
  };
}

function buildDecisions(
  tradeoffs: readonly TradeoffRecord[],
  depth: ModeDepth,
): DecisionsLayer {
  const { limit, rationale, status } = depth.decisions;
  const shown = limit === null ? tradeoffs : tradeoffs.slice(0, limit);

  return {
    kind: "decisions",
    id: "decisions",
    number: 2,
    title: "Engineering decisions",
    summary:
      tradeoffs.length === 0
        ? "None recorded"
        : pluralize(tradeoffs.length, "decision"),
    emptyMessage: tradeoffs.length === 0 ? EMPTY_MESSAGES.decisions : null,
    items: shown.map((tradeoff) => ({
      identifier: depth.anatomy ? tradeoff.id : null,
      // Depth without rationale (Recruiter) keeps the curated links only.
      ...reasoning(
        rationale ? (tradeoff.rationale ?? null) : null,
        getDecisionEvidence(tradeoff.id),
      ),
      name: tradeoff.name,
      summary: tradeoff.summary,
      gained: tradeoff.exchange
        ? VALUE_LABELS[tradeoff.exchange.gained]
        : "Not recorded",
      sacrificed: tradeoff.exchange
        ? VALUE_LABELS[tradeoff.exchange.sacrificed]
        : "Not recorded",
      statusLabel:
        status && tradeoff.status
          ? TRADEOFF_STATUS_LABELS[tradeoff.status]
          : null,
    })),
    hiddenCount: tradeoffs.length - shown.length,
  };
}

function constraintFields(constraint: ConstraintRecord): Fact[] {
  return [
    ...fact("Platform", constraint.platform),
    ...fact(
      "Deadline",
      constraint.deadline ? formatDate(constraint.deadline) : undefined,
    ),
    ...fact("Skill area", constraint.skillArea),
    ...fact("Jurisdiction", constraint.jurisdiction),
    ...fact("Limit", constraint.limit),
  ];
}

function buildConstraints(
  constraints: readonly ConstraintRecord[],
  depth: ModeDepth,
): ConstraintsLayer {
  const { limit, typedFields } = depth.constraints;
  const shown = limit === null ? constraints : constraints.slice(0, limit);

  return {
    kind: "constraints",
    id: "constraints",
    number: 3,
    title: "Constraints",
    summary:
      constraints.length === 0
        ? "None recorded"
        : pluralize(constraints.length, "constraint"),
    emptyMessage: constraints.length === 0 ? EMPTY_MESSAGES.constraints : null,
    items: shown.map((constraint) => ({
      identifier: depth.anatomy ? constraint.id : null,
      name: constraint.name,
      summary: constraint.summary,
      typeLabel: CONSTRAINT_TYPE_LABELS[constraint.type],
      fields: typedFields ? constraintFields(constraint) : [],
    })),
    hiddenCount: constraints.length - shown.length,
  };
}

function buildObservationItems(
  observations: readonly ObservationRecord[],
  depth: ModeDepth,
): ObservationItem[] {
  if (depth.evidence.observations === "count") return [];

  return [...observations]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .map((observation) => ({
      identifier: depth.anatomy ? observation.id : null,
      typeLabel: humanize(observation.type),
      date: formatDate(observation.timestamp),
      scope: depth.anatomy ? observation.scope : null,
      observer: depth.anatomy
        ? `${observation.observer.type.toLowerCase()} ${observation.observer.id}`
        : null,
      provenance:
        depth.anatomy && observation.provenance
          ? `${observation.provenance.origin} · ${humanize(
              observation.provenance.collectionMethod.toLowerCase(),
            ).toLowerCase()}`
          : null,
      metadataKeys: depth.anatomy
        ? Object.keys(observation.metadata ?? {})
        : [],
    }));
}

function buildEvidence(
  project: ProjectRecord,
  observations: readonly ObservationRecord[],
  depth: ModeDepth,
): EvidenceLayer {
  const { deploymentDetail, repositoryDetail } = depth.evidence;
  const { deployment, repository } = project;

  const deploymentModel = deployment
    ? {
        summary: `${PLATFORM_LABELS[deployment.platform]} · ${
          ENVIRONMENT_LABELS[deployment.environment]
        }`,
        url: safeUrl(deployment.url),
        facts: deploymentDetail
          ? [
              ...fact("Service type", deployment.serviceType),
              ...fact("Region", deployment.region),
              ...(depth.anatomy
                ? [
                    ...(deployment.coldStart === undefined
                      ? []
                      : [
                          {
                            label: "Cold start",
                            value: deployment.coldStart ? "Yes" : "No",
                          },
                        ]),
                    ...fact("Project id", deployment.projectId),
                    ...fact("Team id", deployment.teamId),
                    ...fact("Host", deployment.host),
                    ...fact("Infrastructure", deployment.infrastructure),
                  ]
                : []),
            ]
          : [],
      }
    : null;

  const repositoryModel =
    repository && repository.host !== "NONE"
      ? {
          label:
            repository.host === "GITHUB"
              ? "GitHub"
              : repository.host === "GITLAB"
                ? "GitLab"
                : "Private repository",
          url: repositoryUrl(repository),
          facts: repositoryDetail
            ? [
                ...fact(
                  "Repository",
                  repository.owner && repository.repo
                    ? `${repository.owner}/${repository.repo}`
                    : undefined,
                ),
                ...fact("Project id", repository.projectId),
                ...fact("Visibility", repository.visibilityReason),
              ]
            : [],
        }
      : null;

  const links = (project.links ?? []).flatMap((link) => {
    const url = safeUrl(link.url);
    return url
      ? [{ label: link.label ?? humanize(link.type.toLowerCase()), url }]
      : [];
  });
  const technologies = [...(project.technologies ?? [])];

  const isEmpty =
    !deploymentModel &&
    !repositoryModel &&
    links.length === 0 &&
    technologies.length === 0 &&
    observations.length === 0;

  const parts = [
    deploymentModel ? "Deployment recorded" : null,
    technologies.length > 0
      ? pluralize(technologies.length, "technology", "technologies")
      : null,
    observations.length > 0
      ? pluralize(observations.length, "observation")
      : null,
  ].filter(Boolean);

  return {
    kind: "evidence",
    id: "evidence",
    number: 4,
    title: "Evidence",
    summary: isEmpty ? "None recorded" : parts.join(" · ") || "Source recorded",
    emptyMessage: isEmpty ? EMPTY_MESSAGES.evidence : null,
    deployment: deploymentModel,
    repository: repositoryModel,
    links,
    technologies,
    observations: {
      depth: depth.evidence.observations,
      count: observations.length,
      items: buildObservationItems(observations, depth),
    },
  };
}

function buildEvolution(
  chain: EvolutionNode[],
  depth: ModeDepth,
): EvolutionLayer {
  return {
    kind: "evolution",
    id: "evolution",
    number: 5,
    title: "Evolution",
    summary: `${chain.length} versions`,
    emptyMessage: null,
    nodes: chain.map((node) => ({
      ...node,
      summary: depth.evolution.summaries ? node.summary : null,
    })),
  };
}

/**
 * Builds everything the shared renderer shows for one project in one mode.
 * Pure: the same registry truth goes in for every mode, and only presentation
 * and depth (see MODE_DEPTH) differ. There is no per-project branching here.
 */
export function buildProjectView(
  project: ProjectRecord,
  mode: ObservatoryMode,
  sources: ProjectViewSources = registrySources,
): ProjectViewModel {
  const depth = MODE_DEPTH[mode];
  const observations = sources.getObservationsByProject(project.id);
  const chain = buildEvolutionChain(project, sources);

  const layers: ProjectLayer[] = [
    buildArchitecture(project, depth),
    buildDecisions(sources.getTradeoffsByProject(project.id), depth),
    buildConstraints(sources.getConstraintsByProject(project.id), depth),
    buildEvidence(project, observations, depth),
  ];
  if (chain) layers.push(buildEvolution(chain, depth));

  return {
    projectId: project.id,
    mode,
    header: {
      name: project.name,
      versionLabel:
        project.version === undefined ? null : `v${project.version}`,
      summary: project.summary,
      statusLabel: PROJECT_STATUS_LABELS[project.status],
      statusDetail: statusDetail(project),
    },
    opening: {
      entryQuestion: project.entryQuestion ?? null,
      thesis: project.thesis ?? null,
      engineeringIdentity: project.engineeringIdentity ?? null,
      capability: project.capability ?? null,
    },
    visualization: applyLens(
      buildVisualizationGraph(project, sources),
      depth.lens,
    ),
    layers,
  };
}
