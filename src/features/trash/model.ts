import { effectiveMode } from "@/components/shell/apps/registry";
import { getProjects } from "@/data/registry/store";
import type { ProjectRecord, RegistryId } from "@/data/registry/types";
import { formatDate } from "@/features/projects/format";
import { projectLabel } from "@/features/projects/portfolio";
import type { ObservatoryMode } from "@/lib/observatory-mode";

/**
 * What the dock's Trash holds: work that has been retired, kept on record.
 *
 * Nothing in the product lets a visitor delete anything, so Trash is not a
 * place for deleted things. Its honest content is the registry's own retired
 * work: projects whose status is Archived. Nothing is deleted from it, and it
 * shows only what the registry records: a reason or a date that is not
 * recorded is said to be missing, never filled in.
 */

/**
 * The name each mode gives this place. The same names appear in the dock's
 * tooltip (see the drift guard in the tests), so the dock and the window the
 * dock opens never disagree.
 */
export const TRASH_NAMES: Readonly<Record<ObservatoryMode, string>> = {
  recruiter: "Recycle Bin",
  explorer: "Archive Vault",
  engineer: "Null Container",
};

export interface VaultSources {
  getProjects(): readonly ProjectRecord[];
}

export const vaultSources: VaultSources = { getProjects };

export interface VaultEntry {
  id: RegistryId;
  label: string;
  summary: string;
  /** As recorded, or null when the registry has no reason for it. */
  reason: string | null;
  /** As recorded, or null when the registry has no date for it. */
  retiredOn: string | null;
  /** The project recorded as following this one. Explorer and Engineer only. */
  succeededBy: { id: RegistryId; label: string } | null;
  /** Engineer only: the registry's own identifiers. */
  anatomy: { identifier: RegistryId; status: string; type: string } | null;
}

export interface VaultView {
  mode: ObservatoryMode;
  name: string;
  entries: VaultEntry[];
}

/** Retired work is exactly the registry's Archived status, nothing inferred. */
export function isRetired(project: ProjectRecord): boolean {
  return project.status === "ARCHIVED";
}

export function buildVaultView(
  requestedMode: ObservatoryMode | null,
  sources: VaultSources = vaultSources,
): VaultView {
  const mode = effectiveMode(requestedMode);
  const projects = sources.getProjects();
  const byId = new Map(projects.map((project) => [project.id, project]));
  const connected = mode !== "recruiter";

  const entries = projects.filter(isRetired).map((project): VaultEntry => {
    const successor = project.successor ? byId.get(project.successor) : null;
    return {
      id: project.id,
      label: projectLabel(project),
      summary: project.summary,
      reason: project.archiveReason?.trim() || null,
      retiredOn: project.archivedAt ? formatDate(project.archivedAt) : null,
      succeededBy:
        connected && successor
          ? { id: successor.id, label: projectLabel(successor) }
          : null,
      anatomy:
        mode === "engineer"
          ? {
              identifier: project.id,
              status: project.status,
              type: project.type,
            }
          : null,
    };
  });

  return { mode, name: TRASH_NAMES[mode], entries };
}
