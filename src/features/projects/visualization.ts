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
}

/**
 * The mode-independent truth behind the primary visualization: the project and
 * the things the registry says it is connected to. Every lens reads this same
 * graph; none of them can add to it.
 */
export interface VisualizationGraph {
  center: { id: string; label: string };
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
  center: { id: string; label: string };
  nodes: readonly RenderedVisualizationNode[];
  /** Nodes the lens chose not to draw. */
  hiddenCount: number;
}

const SUMMARY_NODE_LIMIT = 6;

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
      });
    }
  }

  return { center: { id: project.id, label: project.name }, nodes };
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
  constellation: "How this project connects",
  structure: "Recorded structure",
};

/**
 * Renders the shared graph through one lens. The summary lens is bounded and
 * keeps only the highest-signal nodes; the others show everything. Only the
 * Structure lens exposes registry identifiers. The graph is never modified.
 */
export function applyLens(
  graph: VisualizationGraph,
  lens: VisualizationLens,
): ProjectVisualization {
  const limit = lens === "summary" ? SUMMARY_NODE_LIMIT : graph.nodes.length;
  const visible = graph.nodes.slice(0, limit);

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
