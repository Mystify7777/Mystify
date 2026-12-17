import type { ProjectRecord } from "@/data/registry/types";
import { investigationsFor } from "@/features/engineer/engine-room/investigation/registry";
import {
  verifiedLiveProject,
  type LiveProject,
} from "@/features/live/live-projects";
import { repositoryUrl, safeUrl } from "@/features/projects/view-model";

/**
 * What a visitor can do from a project's detail, decided from the registry
 * record alone. An action that has nothing behind it is absent, never
 * disabled: the detail shows no dead buttons.
 */
export interface ProjectActions {
  /** Verified deployment with an https URL: the only launchable project. */
  live: LiveProject | null;
  /**
   * A URL the registry holds but nobody has verified. Offered as a labelled
   * link, never as a launch, and never alongside a verified one.
   */
  recordedUrl: string | null;
  repository: { label: string; url: string } | null;
  /** Other recorded links, minus anything already shown above. */
  links: { label: string; url: string }[];
  /** Authored Engine Room investigations for this project. */
  investigations: number;
}

export function buildProjectActions(project: ProjectRecord): ProjectActions {
  const live = verifiedLiveProject(project);
  const recordedUrl =
    !live && project.deploymentStatus === "URL_RECORDED"
      ? safeUrl(project.deployment?.url)
      : null;

  const repoUrl = project.repository ? repositoryUrl(project.repository) : null;
  const repository =
    repoUrl && project.repository
      ? {
          label: project.repository.host === "GITHUB" ? "GitHub" : "Repository",
          url: repoUrl,
        }
      : null;

  const shown = new Set(
    [live?.url, recordedUrl, repoUrl].filter((url): url is string => !!url),
  );
  const links = (project.links ?? []).flatMap((link) => {
    const url = safeUrl(link.url);
    if (!url || shown.has(url)) return [];
    shown.add(url);
    return [
      {
        label:
          link.label ??
          link.type.charAt(0) +
            link.type.slice(1).toLowerCase().replace(/_/g, " "),
        url,
      },
    ];
  });

  return {
    live,
    recordedUrl,
    repository,
    links,
    investigations: investigationsFor(project.id).length,
  };
}

export const hasProjectActions = (actions: ProjectActions) =>
  Boolean(
    actions.live ||
    actions.recordedUrl ||
    actions.repository ||
    actions.links.length > 0 ||
    actions.investigations > 0,
  );
