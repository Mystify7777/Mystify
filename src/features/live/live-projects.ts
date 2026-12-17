import type { ProjectRecord, RegistryId } from "@/data/registry/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { RECRUITER_SEQUENCE } from "@/features/recruiter/flagship-content";
import { projectLabel } from "@/features/projects/portfolio";

/** A project with a recorded public URL, ready to open as a desktop icon. */
export interface LiveProject {
  projectId: RegistryId;
  title: string;
  url: string;
  /** Only `VERIFIED_LIVE` means someone checked. A recorded URL is not proof. */
  verified: boolean;
  windowId: string;
}

const LIVE_PREFIX = "live:";

export const liveWindowId = (projectId: RegistryId) =>
  `${LIVE_PREFIX}${projectId}`;

export const isLiveWindowId = (id: string) => id.startsWith(LIVE_PREFIX);

export function toLiveProject(project: ProjectRecord): LiveProject | null {
  const url = project.deployment?.url;
  const status = project.deploymentStatus;
  if (!url || (status !== "VERIFIED_LIVE" && status !== "URL_RECORDED")) {
    return null;
  }
  // Only plain web links are ever put in a frame or a link.
  if (!/^https:\/\//i.test(url)) return null;
  return {
    projectId: project.id,
    title: projectLabel(project),
    url,
    verified: status === "VERIFIED_LIVE",
    windowId: liveWindowId(project.id),
  };
}

/**
 * The hosted project a visitor may launch from its detail: only a verified
 * deployment with a plain https URL. A recorded URL is not proof.
 */
export function verifiedLiveProject(
  project: ProjectRecord,
): LiveProject | null {
  const live = toLiveProject(project);
  return live?.verified ? live : null;
}

/**
 * The live projects a mode puts on its desktop. Recruiter shows the featured
 * four, in the same order as its quick access panel. Explorer and Engineer
 * show every project that has a recorded URL, in registry order. Nothing is
 * listed without a recorded URL.
 */
export function getLiveProjects(
  projects: readonly ProjectRecord[],
  mode: ObservatoryMode | null,
): LiveProject[] {
  if (mode === null) return [];
  if (mode === "recruiter") {
    const byId = new Map(projects.map((project) => [project.id, project]));
    return RECRUITER_SEQUENCE.flatMap((id) => {
      const live = byId.get(id) && toLiveProject(byId.get(id)!);
      return live ? [live] : [];
    });
  }
  return projects.flatMap((project) => {
    const live = toLiveProject(project);
    return live ? [live] : [];
  });
}

/**
 * The site's own icon, from its own host. Not every site has one at this
 * path, so the desktop falls back to a letter when it does not load.
 */
export function siteIconUrl(url: string): string {
  return `${new URL(url).origin}/favicon.ico`;
}
