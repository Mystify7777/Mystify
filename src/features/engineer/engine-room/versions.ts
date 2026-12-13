import { buildEvolutionChain } from "@/features/projects/evolution";
import { PROJECT_STATUS_LABELS } from "@/features/projects/format";
import { projectLabel } from "@/features/projects/portfolio";
import { investigationsFor } from "./investigation/registry";
import { DEPLOYMENT_STATUS_LABELS, type EngineRoomSources } from "./model";
import type { ProjectRecord } from "@/data/registry/types";

export interface VersionColumn {
  id: string;
  label: string;
  isCurrent: boolean;
  /** One value per row, in row order. `null` is shown as "Not recorded". */
  values: (string | null)[];
}

export interface VersionComparison {
  rows: string[];
  columns: VersionColumn[];
}

const count = (n: number, noun: string) =>
  n === 0 ? null : `${n} ${noun}${n === 1 ? "" : "s"}`;

const repo = (project: ProjectRecord) =>
  project.repository?.owner && project.repository.repo
    ? `${project.repository.owner}/${project.repository.repo}`
    : null;

/**
 * Each version side by side, read straight from its own registry record.
 * Versions stay separate columns: nothing is merged, averaged or carried from
 * one version to the next, and a blank stays blank.
 */
export function compareVersions(
  project: ProjectRecord,
  sources: EngineRoomSources,
): VersionComparison | null {
  const chain = buildEvolutionChain(project, sources);
  if (!chain) return null;
  const rows = [
    "Status",
    "Repository",
    "Technologies",
    "Deployment status",
    "Recorded tradeoffs",
    "Recorded constraints",
    "Investigations",
  ];
  const columns = chain.flatMap((node) => {
    const record = sources.getProject(node.id);
    if (!record) return [];
    return [
      {
        id: record.id,
        label: projectLabel(record),
        isCurrent: node.isCurrent,
        values: [
          PROJECT_STATUS_LABELS[record.status],
          repo(record),
          record.technologies?.length ? record.technologies.join(", ") : null,
          record.deploymentStatus
            ? DEPLOYMENT_STATUS_LABELS[record.deploymentStatus]
            : null,
          count(sources.getTradeoffsByProject(record.id).length, "tradeoff"),
          count(
            sources.getConstraintsByProject(record.id).length,
            "constraint",
          ),
          count(investigationsFor(record.id).length, "investigation"),
        ],
      },
    ];
  });
  return { rows, columns };
}
