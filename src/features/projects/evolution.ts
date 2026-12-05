import type { ProjectRecord } from "@/data/registry/types";
import { PROJECT_STATUS_LABELS } from "@/features/projects/format";
import type { ProjectViewSources } from "@/features/projects/sources";

export interface EvolutionNode {
  id: string;
  /** "v0", "v1", ... when the registry records a version. */
  versionLabel: string | null;
  name: string;
  statusLabel: string;
  summary: string;
  isCurrent: boolean;
}

const toNode = (record: ProjectRecord, currentId: string): EvolutionNode => ({
  id: record.id,
  versionLabel: record.version === undefined ? null : `v${record.version}`,
  name: record.name,
  statusLabel: PROJECT_STATUS_LABELS[record.status],
  summary: record.summary,
  isCurrent: record.id === currentId,
});

/**
 * Builds the full predecessor → successor chain around a project, ordered
 * oldest first. Returns null when the project has no resolvable relatives,
 * because the layer exists only for projects that evolved.
 *
 * Walks tolerate bad data: a cycle stops at the first repeat, and a dangling
 * reference simply ends that direction of the chain.
 */
export function buildEvolutionChain(
  project: ProjectRecord,
  sources: Pick<ProjectViewSources, "getProject">,
): EvolutionNode[] | null {
  const seen = new Set<string>([project.id]);

  const earlier: ProjectRecord[] = [];
  for (
    let id = project.predecessor;
    id && !seen.has(id);
    id = earlier[earlier.length - 1]?.predecessor
  ) {
    const record = sources.getProject(id);
    if (!record) break;
    seen.add(id);
    earlier.push(record);
  }

  const later: ProjectRecord[] = [];
  for (
    let id = project.successor;
    id && !seen.has(id);
    id = later[later.length - 1]?.successor
  ) {
    const record = sources.getProject(id);
    if (!record) break;
    seen.add(id);
    later.push(record);
  }

  if (earlier.length === 0 && later.length === 0) return null;

  return [...earlier.reverse(), project, ...later].map((record) =>
    toNode(record, project.id),
  );
}
