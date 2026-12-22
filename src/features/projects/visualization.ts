import type { ProjectRecord } from "@/data/registry/types";
import type { VisualizationLens } from "@/features/projects/depth";
import {
  ENVIRONMENT_LABELS,
  PLATFORM_LABELS,
} from "@/features/projects/format";
import type { ProjectViewSources } from "@/features/projects/sources";

export type VisualizationNodeKind =
  "deployment" | "repository" | "technology" | "predecessor" | "successor";

export interface VisualizationNode {
  id: string;
  kind: VisualizationNodeKind;
  label: string;
  detail: string | null;
  /** The registry record a version neighbour leads to. Version nodes only. */
  projectId?: string;
}

/**
 * The mode-independent truth behind the primary visualization: the project and
 * the things the registry says it is connected to. Every lens reads this same
 * graph; none of them can add to it.
 */
export interface VisualizationGraph {
  /** `version` is "v1" for a versioned project, null for one without. */
  center: { id: string; label: string; version: string | null };
  nodes: readonly VisualizationNode[];
}

export interface RenderedVisualizationNode extends VisualizationNode {
  /** Lens-specific caption for the node's kind. */
  tag: string;
  /** Registry identifier. Present only in the Structure (Engineer) lens. */
  identifier: string | null;
}

export interface ProjectVisualization {
  lens: VisualizationLens;
  caption: string;
  center: { id: string; label: string; version: string | null };
  nodes: readonly RenderedVisualizationNode[];
  /** Nodes the lens chose not to draw. */
  hiddenCount: number;
}

const SUMMARY_NODE_LIMIT = 6;

/**
 * When the summary lens must drop nodes, it keeps the highest-signal ones:
 * where it runs, where it lives, and how it evolved. Technologies fill
 * whatever room is left, so a long stack can never hide a version link.
 */
const SUMMARY_PRIORITY: readonly VisualizationNodeKind[] = [
  "deployment",
  "repository",
  "predecessor",
  "successor",
  "technology",
];

function selectSummaryNodes(
  nodes: readonly VisualizationNode[],
): readonly VisualizationNode[] {
  if (nodes.length <= SUMMARY_NODE_LIMIT) return nodes;

  const rank = (node: VisualizationNode) => SUMMARY_PRIORITY.indexOf(node.kind);
  // Array.sort is stable, so equal-priority nodes keep their registry order.
  const kept = new Set(
    [...nodes]
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, SUMMARY_NODE_LIMIT)
      .map((node) => node.id),
  );

  // Draw in the graph's own order so lenses stay visually consistent.
  return nodes.filter((node) => kept.has(node.id));
}

const versionOrName = (record: ProjectRecord) =>
  record.version === undefined ? record.name : `v${record.version}`;

export function buildVisualizationGraph(
  project: ProjectRecord,
  sources: Pick<ProjectViewSources, "getProject">,
): VisualizationGraph {
  const nodes: VisualizationNode[] = [];

  if (project.deployment) {
    const { platform, environment, url } = project.deployment;
    nodes.push({
      id: "deployment",
      kind: "deployment",
      label: PLATFORM_LABELS[platform],
      detail: [ENVIRONMENT_LABELS[environment], url]
        .filter(Boolean)
        .join(" · "),
    });
  }

  if (project.repository && project.repository.host !== "NONE") {
    const { host, owner, repo } = project.repository;
    nodes.push({
      id: "repository",
      kind: "repository",
      label:
        host === "GITHUB" ? "GitHub" : host === "GITLAB" ? "GitLab" : "Private",
      detail: owner && repo ? `${owner}/${repo}` : null,
    });
  }

  for (const technology of project.technologies ?? []) {
    nodes.push({
      id: `technology:${technology}`,
      kind: "technology",
      label: technology,
      detail: null,
    });
  }

  for (const [kind, id] of [
    ["predecessor", project.predecessor],
    ["successor", project.successor],
  ] as const) {
    const record = id ? sources.getProject(id) : undefined;
    if (record) {
      nodes.push({
        id: `${kind}:${record.id}`,
        kind,
        label: versionOrName(record),
        detail: null,
        projectId: record.id,
      });
    }
  }

  return {
    center: {
      id: project.id,
      label: project.name,
      version: project.version === undefined ? null : `v${project.version}`,
    },
    nodes,
  };
}

const TAGS: Record<VisualizationLens, Record<VisualizationNodeKind, string>> = {
  summary: {
    deployment: "Deployed on",
    repository: "Source",
    technology: "Built with",
    predecessor: "Earlier",
    successor: "Later",
  },
  constellation: {
    deployment: "Where it runs",
    repository: "Where it lives",
    technology: "Stack",
    predecessor: "Earlier version",
    successor: "Later version",
  },
  structure: {
    deployment: "DEPLOYMENT",
    repository: "REPOSITORY",
    technology: "TECHNOLOGY",
    predecessor: "PREDECESSOR",
    successor: "SUCCESSOR",
  },
};

const CAPTIONS: Record<VisualizationLens, string> = {
  summary: "Stack and deployment at a glance",
  constellation: "What the registry records",
  structure: "Recorded structure",
};

/**
 * Renders the shared graph through one lens. The summary lens is bounded and
 * keeps the highest-signal nodes (see SUMMARY_PRIORITY); the others show
 * everything. Only the
 * Structure lens exposes registry identifiers. The graph is never modified.
 */
export function applyLens(
  graph: VisualizationGraph,
  lens: VisualizationLens,
): ProjectVisualization {
  const visible =
    lens === "summary" ? selectSummaryNodes(graph.nodes) : graph.nodes;

  return {
    lens,
    caption: CAPTIONS[lens],
    center: graph.center,
    nodes: visible.map((node) => ({
      ...node,
      detail: lens === "summary" ? null : node.detail,
      tag: TAGS[lens][node.kind],
      identifier: lens === "structure" ? node.id : null,
    })),
    hiddenCount: graph.nodes.length - visible.length,
  };
}

/**
 * The same facts, arranged for reading rather than drawing. The registry
 * records categories of fact about a project (where it runs, where it lives,
 * what it is built with) and one real relationship: which version comes
 * before and after it. So the arrangement has groups, and only the version
 * neighbours are connected to anything. Nothing is added; a lens that dropped
 * a node still has dropped it here.
 */
export interface VisualizationPlate {
  lens: VisualizationLens;
  caption: string;
  title: string;
  version: string | null;
  earlier: RenderedVisualizationNode | null;
  later: RenderedVisualizationNode | null;
  deployment: RenderedVisualizationNode | null;
  repository: RenderedVisualizationNode | null;
  technologies: readonly RenderedVisualizationNode[];
  /** Nodes the lens chose not to show (the summary's technology overflow). */
  hiddenCount: number;
  /** The registry records none of it. Say so instead of drawing nothing. */
  empty: boolean;
}

export function arrangeVisualization(
  visualization: ProjectVisualization,
): VisualizationPlate {
  const first = (kind: VisualizationNodeKind) =>
    visualization.nodes.find((node) => node.kind === kind) ?? null;
  const technologies = visualization.nodes.filter(
    (node) => node.kind === "technology",
  );
  const earlier = first("predecessor");
  const later = first("successor");
  const deployment = first("deployment");
  const repository = first("repository");

  return {
    lens: visualization.lens,
    caption: visualization.caption,
    title: visualization.center.label,
    version: visualization.center.version,
    earlier,
    later,
    deployment,
    repository,
    technologies,
    hiddenCount: visualization.hiddenCount,
    empty:
      !earlier &&
      !later &&
      !deployment &&
      !repository &&
      technologies.length === 0,
  };
}
