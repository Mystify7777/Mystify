import type { ProjectRecord } from "@/data/registry/types";
import {
  getCaseStudy,
  type EvidenceLink,
} from "@/features/projects/case-studies";
import { buildEvolutionChain } from "@/features/projects/evolution";
import { PROJECT_STATUS_LABELS } from "@/features/projects/format";
import {
  getProjectMedia,
  type MediaClip,
  type MediaImage,
  type ProjectMedia,
} from "@/features/projects/project-media";
import { projectLabel } from "@/features/projects/portfolio";
import { registrySources } from "@/features/projects/sources";
import {
  RECRUITER_SEQUENCE,
  toFlagshipCardModel,
} from "@/features/recruiter/flagship-content";

/** The two modes that have a Showcase. Engineer reads the index instead. */
export type ShowcaseMode = "explorer" | "recruiter";

/** Most feature beats one project gets in Explorer. */
export const MAX_FEATURE_BEATS = 3;

export interface IdentityBeat {
  kind: "identity";
  id: string;
  navLabel: string;
  projectId: string;
  name: string;
  identity: string | null;
  product: string;
  role: string | null;
  stack: string | null;
  statusLabel: string;
  media: MediaImage | null;
}

export interface FeatureBeat {
  kind: "feature";
  id: string;
  navLabel: string;
  projectId: string;
  projectName: string;
  title: string;
  detail: string;
  qualifier: string | null;
  evidence: EvidenceLink[];
  media: MediaImage | null;
  clip: MediaClip | null;
}

/** Recruiter's single "what backs it" beat: the strongest points, then proof. */
export interface ProofBeat {
  kind: "proof";
  id: string;
  navLabel: string;
  projectId: string;
  projectName: string;
  points: { title: string; detail: string }[];
  proof: EvidenceLink | null;
  media: MediaImage | null;
}

export interface HistoryBeat {
  kind: "history";
  id: string;
  navLabel: string;
  projectId: string;
  projectName: string;
  story: string | null;
  versions: {
    id: string;
    label: string;
    statusLabel: string;
    summary: string;
    isCurrent: boolean;
    media: MediaImage | null;
  }[];
}

export interface MoreBeat {
  kind: "more";
  id: string;
  navLabel: string;
  tiles: { id: string; label: string; statusLabel: string }[];
}

export type ShowcaseBeat =
  IdentityBeat | FeatureBeat | ProofBeat | HistoryBeat | MoreBeat;

type MediaMap = Readonly<Partial<Record<string, ProjectMedia>>>;

function capabilityImage(media: ProjectMedia | undefined, title: string) {
  return (
    media?.features?.find((feature) => feature.capability === title) ??
    (media?.hero?.capability === title ? media.hero : null)
  );
}

function featureBeats(
  project: ProjectRecord,
  media: ProjectMedia | undefined,
): FeatureBeat[] {
  const points = getCaseStudy(project.id)?.capabilities ?? [];
  return points.slice(0, MAX_FEATURE_BEATS).map((point, index) => ({
    kind: "feature",
    id: `${project.id}:feature-${index + 1}`,
    navLabel: `${projectLabel(project)}: ${point.title}`,
    projectId: project.id,
    projectName: projectLabel(project),
    title: point.title,
    detail: point.detail,
    qualifier: point.qualifier ?? null,
    evidence: point.evidence,
    media: capabilityImage(media, point.title),
    clip: media?.clip?.capability === point.title ? media.clip : null,
  }));
}

/**
 * The Showcase's beats, in order: each featured project in the agreed order,
 * then the rest as one beat. Explorer gets the long story (identity, each
 * capability, how it developed); Recruiter the short one (identity, then what
 * backs it). Both read the same records, case studies and media; only how much
 * is shown differs. Anything missing is simply not a beat.
 */
export function buildShowcase(
  projects: readonly ProjectRecord[],
  mode: ShowcaseMode,
  media: MediaMap = {},
): ShowcaseBeat[] {
  const byId = new Map(projects.map((project) => [project.id, project]));
  const featured = RECRUITER_SEQUENCE.flatMap((id) => {
    const project = byId.get(id);
    return project ? [project] : [];
  });
  const beats: ShowcaseBeat[] = [];
  const told = new Set<string>(featured.map((project) => project.id));

  for (const project of featured) {
    const projectMedia = getProjectMedia(project.id, media);
    const card = toFlagshipCardModel(project);
    const study = getCaseStudy(project.id);

    beats.push({
      kind: "identity",
      id: `${project.id}:identity`,
      navLabel: projectLabel(project),
      projectId: project.id,
      name: projectLabel(project),
      identity: card.engineeringIdentity || null,
      product: card.product,
      role: card.role,
      stack: card.stack,
      statusLabel: PROJECT_STATUS_LABELS[project.status],
      media: projectMedia?.hero ?? null,
    });

    if (mode === "explorer") {
      beats.push(...featureBeats(project, projectMedia));
      const chain = buildEvolutionChain(project, registrySources);
      if (chain && chain.length > 1) {
        for (const node of chain) told.add(node.id);
        beats.push({
          kind: "history",
          id: `${project.id}:history`,
          navLabel: `${projectLabel(project)}: how it developed`,
          projectId: project.id,
          projectName: projectLabel(project),
          story: study?.evolution ?? null,
          versions: chain.map((node) => ({
            id: node.id,
            label: node.versionLabel ?? node.name,
            statusLabel: node.statusLabel,
            summary: node.summary,
            isCurrent: node.isCurrent,
            media: getProjectMedia(node.id, media)?.hero ?? null,
          })),
        });
      }
    } else {
      const points = (study?.capabilities ?? []).slice(0, 2);
      if (points.length > 0 || study?.proof) {
        beats.push({
          kind: "proof",
          id: `${project.id}:proof`,
          navLabel: `${projectLabel(project)}: what backs it`,
          projectId: project.id,
          projectName: projectLabel(project),
          points: points.map(({ title, detail }) => ({ title, detail })),
          proof: study?.proof ?? null,
          // The shot for a capability actually shown here, whatever order the
          // manifest lists them in; none if the shown ones have no screenshot.
          media:
            points
              .map((point) => capabilityImage(projectMedia, point.title))
              .find((image) => image !== null) ?? null,
        });
      }
    }
  }

  const rest = projects.filter((project) => !told.has(project.id));
  if (rest.length > 0) {
    beats.push({
      kind: "more",
      id: "more",
      navLabel: "More work",
      tiles: rest.map((project) => ({
        id: project.id,
        label: projectLabel(project),
        statusLabel: PROJECT_STATUS_LABELS[project.status],
      })),
    });
  }
  return beats;
}
