import type { ProjectRecord } from "@/data/registry/types";
import type { ObservatoryMode } from "@/state/use-observatory-store";
import { getCaseStudy } from "@/features/projects/case-studies";
import { MODE_DEPTH } from "@/features/projects/depth";
import { buildEvolutionChain } from "@/features/projects/evolution";
import { PROJECT_STATUS_LABELS } from "@/features/projects/format";
import {
  TIER_LABELS,
  TIER_ORDER,
  describeDeployment,
  getPortfolioTier,
  projectLabel,
  type PortfolioTier,
} from "@/features/projects/portfolio";
import { buildProjectActions } from "@/features/projects/project-actions";
import {
  registrySources,
  type ProjectViewSources,
} from "@/features/projects/sources";
// Both orders are owned by the Recruiter layer; the index only follows them.
import {
  FLAGSHIP_SEQUENCE,
  RECRUITER_SEQUENCE,
} from "@/features/recruiter/flagship-content";

export interface IndexEntry {
  id: string;
  /** "AquaVeda v1" for versioned projects. */
  label: string;
  versionLabel: string | null;
  /** Primary scan signals. */
  entryQuestion: string | null;
  engineeringIdentity: string | null;
  /** Shown only when there is no entry question to scan. */
  summary: string;
  statusLabel: string;
  deployment: string;
  /** Engineer anatomy; null in every other mode. */
  identifier: string | null;
  typeCode: string | null;
}

export interface IndexGroup {
  id: string;
  /** Present for connected groups (a version chain). */
  label: string | null;
  /** True when the entries are versions of one project, in order. */
  connected: boolean;
  entries: IndexEntry[];
}

export interface IndexSection {
  /** null only for a project that fits no locked tier. */
  tier: PortfolioTier | null;
  label: string | null;
  groups: IndexGroup[];
  count: number;
}

/** A Recruiter card: enough to understand the project without opening it. */
export interface FeaturedEntry {
  id: string;
  label: string;
  statusLabel: string;
  deployment: string;
  summary: string;
  /** Null when no contribution wording has been confirmed. */
  role: string | null;
  technologies: string[];
  /** Verified deployments only. */
  liveUrl: string | null;
  repository: { label: string; url: string } | null;
}

export interface ProjectIndexModel {
  mode: ObservatoryMode;
  total: number;
  /** Recruiter only, and then left out of the sections below. */
  featured: FeaturedEntry[];
  sections: IndexSection[];
}

function toEntry(project: ProjectRecord, anatomy: boolean): IndexEntry {
  return {
    id: project.id,
    label: projectLabel(project),
    versionLabel: project.version === undefined ? null : `v${project.version}`,
    entryQuestion: project.entryQuestion ?? null,
    engineeringIdentity: project.engineeringIdentity ?? null,
    summary: project.summary,
    statusLabel: PROJECT_STATUS_LABELS[project.status],
    deployment: describeDeployment(project),
    identifier: anatomy ? project.id : null,
    typeCode: anatomy ? project.type : null,
  };
}

function toFeatured(project: ProjectRecord): FeaturedEntry {
  const study = getCaseStudy(project.id);
  const actions = buildProjectActions(project);

  return {
    id: project.id,
    label: projectLabel(project),
    statusLabel: PROJECT_STATUS_LABELS[project.status],
    deployment: describeDeployment(project),
    summary: study?.summary ?? project.summary,
    role: study?.role ?? null,
    technologies: [...(project.technologies ?? [])],
    liveUrl: actions.live?.url ?? null,
    repository: actions.repository,
  };
}

/** Flagships follow their locked sequence; everything else keeps registry order. */
function orderWithinTier(
  tier: PortfolioTier | null,
  projects: ProjectRecord[],
): ProjectRecord[] {
  if (tier !== "flagship") return projects;

  const rank = (project: ProjectRecord) => {
    const index = FLAGSHIP_SEQUENCE.indexOf(project.id);
    return index === -1 ? FLAGSHIP_SEQUENCE.length : index;
  };
  return [...projects].sort((a, b) => rank(a) - rank(b));
}

/**
 * Evolution projects are grouped into connected chains, oldest first, so a
 * version history reads as one story without being flattened into one entry.
 * Chain order comes from the same walker the project view uses.
 *
 * Only a contiguous run of Evolution-tier versions is ever connected: if a
 * member in the middle of a chain belongs to another tier, the chain is split
 * there, because "connected" would otherwise claim a link the data does not
 * have between the two remaining members.
 */
function groupEvolution(
  projects: ProjectRecord[],
  sources: ProjectViewSources,
  anatomy: boolean,
): IndexGroup[] {
  const inTier = new Set(projects.map((project) => project.id));
  const placed = new Set<string>();
  const groups: IndexGroup[] = [];

  for (const project of projects) {
    if (placed.has(project.id)) continue;

    const ids = buildEvolutionChain(project, sources)?.map(
      (node) => node.id,
    ) ?? [project.id];
    const eligible = (id: string) => inTier.has(id) && !placed.has(id);

    // Grow outward from this project and stop at the first member that is not
    // an unplaced Evolution-tier version.
    const at = ids.indexOf(project.id);
    let start = at;
    let end = at;
    while (start > 0 && eligible(ids[start - 1])) start -= 1;
    while (end < ids.length - 1 && eligible(ids[end + 1])) end += 1;

    const members = ids
      .slice(start, end + 1)
      .map((id) => (id === project.id ? project : sources.getProject(id)))
      .filter((record): record is ProjectRecord => record !== undefined);

    for (const member of members) placed.add(member.id);

    if (members.length <= 1) {
      groups.push({
        id: `project:${project.id}`,
        label: null,
        connected: false,
        entries: [toEntry(project, anatomy)],
      });
      continue;
    }

    groups.push({
      id: `chain:${members[0].id}`,
      label: `${members[0].name} evolution`,
      connected: true,
      entries: members.map((member) => toEntry(member, anatomy)),
    });
  }

  return groups;
}

/**
 * Builds the portfolio index: every registry project, grouped by the locked
 * taxonomy. The same projects appear in every mode (the Projects App is one
 * implementation); mode only decides whether Engineer anatomy is shown.
 * The index lists and links projects; it never renders their content.
 * Recruiter additionally leads with cards for the four featured projects.
 */
export function buildProjectIndex(
  projects: readonly ProjectRecord[],
  mode: ObservatoryMode,
  sources: ProjectViewSources = registrySources,
): ProjectIndexModel {
  const { anatomy } = MODE_DEPTH[mode];
  const byTier = new Map<PortfolioTier | null, ProjectRecord[]>();

  const featured =
    mode === "recruiter"
      ? RECRUITER_SEQUENCE.flatMap(
          (id) => projects.find((project) => project.id === id) ?? [],
        )
      : [];
  const featuredIds = new Set(featured.map((project) => project.id));

  for (const project of projects) {
    if (featuredIds.has(project.id)) continue;
    const tier = getPortfolioTier(project);
    byTier.set(tier, [...(byTier.get(tier) ?? []), project]);
  }

  const sections: IndexSection[] = [];
  for (const tier of [...TIER_ORDER, null] as const) {
    const members = byTier.get(tier);
    if (!members?.length) continue;

    const ordered = orderWithinTier(tier, members);
    const groups =
      tier === "evolution"
        ? groupEvolution(ordered, sources, anatomy).map((group) => {
            // A chain whose newer version is up in the cards holds only history.
            const last = group.entries[group.entries.length - 1];
            const next = sources.getProject(last.id)?.successor;
            return group.connected && next && featuredIds.has(next)
              ? {
                  ...group,
                  label: group.label!.replace(/evolution$/, "earlier versions"),
                }
              : group;
          })
        : ordered.map((project) => ({
            id: `project:${project.id}`,
            label: null,
            connected: false,
            entries: [toEntry(project, anatomy)],
          }));

    sections.push({
      tier,
      label: tier ? TIER_LABELS[tier] : null,
      groups,
      count: members.length,
    });
  }

  return {
    mode,
    total: projects.length,
    featured: featured.map(toFeatured),
    sections,
  };
}
