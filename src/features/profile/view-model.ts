import {
  describeAppState,
  effectiveMode,
  type AppStateNotice,
} from "@/components/shell/apps/registry";
import type { AppIntent } from "@/components/shell/apps/contract";
import { PROFILE_LINKS } from "@/data/profile/links";
import { getProfile } from "@/data/profile/store";
import type { ProfileLesson } from "@/data/profile/types";
import { getProject, getProjects } from "@/data/registry/store";
import type { ProjectRecord, RegistryId } from "@/data/registry/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import {
  profileDepthFor,
  type ProfileLens,
  type ProfileSectionId,
} from "@/features/profile/depth";

/** Where a statement comes from. Shown in Engineer only. */
export interface Provenance {
  kind: "AUTHORED" | "REGISTRY";
  ref: string;
}

export interface LessonItem {
  id: string;
  text: string;
  projectIds: readonly RegistryId[];
  provenance?: Provenance;
}

export interface SeparationItem {
  id: string;
  text: string;
  provenance?: Provenance;
}

export interface DirectionItem {
  id: RegistryId;
  name: string;
  engineeringIdentity?: string;
  provenance?: Provenance;
}

export interface ChainItem {
  id: RegistryId;
  name: string;
  version: number;
  status: string;
  summary: string;
  provenance?: Provenance;
}

export interface ScopeItem {
  id: string;
  level: string;
  concern: string;
  projectName: string;
  projectIds: readonly RegistryId[];
  provenance?: Provenance;
}

export interface CandidateItem {
  id: string;
  name: string;
  note: string;
  provenance?: Provenance;
}

export interface ContributionItem {
  id: string;
  label: string;
  kind: "community-program" | "open-source";
  since?: number;
  href?: string;
  provenance?: Provenance;
}

export interface RecognitionItem {
  id: string;
  label: string;
  since?: number;
  provenance?: Provenance;
}

/** Shown with the engineering identity until the registry confirms it. */
export const IDENTITY_CANDIDATE_NOTE =
  "Candidate. Not yet confirmed as a registry pattern.";

export interface LinkItem {
  id: (typeof PROFILE_LINKS)[number]["id"];
  label: string;
  href: string;
  provenance?: Provenance;
}

export interface NodeReference {
  kind: "project";
  id: RegistryId;
  name: string;
  via: readonly string[];
}

export type ProfileSection =
  | {
      id: "principles";
      identity: {
        name: string;
        status: "candidate";
        note: string;
        provenance?: Provenance;
      };
      distinction: { text: string; provenance?: Provenance };
      separations: SeparationItem[];
      lessons: LessonItem[];
      totalLessons: number;
    }
  | {
      id: "progression";
      chains: { name: string; versions: ChainItem[] }[];
      scope: ScopeItem[];
      candidates: CandidateItem[];
    }
  | { id: "journey" }
  | { id: "direction"; active: DirectionItem[]; planned: DirectionItem[] }
  | { id: "contributions"; items: ContributionItem[] }
  | { id: "recognition"; items: RecognitionItem[] }
  | { id: "links"; links: LinkItem[] }
  | { id: "node"; kind: string; note: string; references: NodeReference[] };

export interface ProfileFocus {
  kind: "project";
  projectId: RegistryId;
  name: string;
  engineeringIdentity?: string;
  lessons: LessonItem[];
  scope?: { level: string; concern: string };
}

export interface ProfileView {
  mode: ObservatoryMode;
  label: string;
  lens: ProfileLens;
  anatomy: boolean;
  identity: {
    name: string;
    degree: string;
    institution: string;
    graduating: number;
    provenance?: Provenance;
  };
  focus: ProfileFocus | null;
  /** Set when the intent points at something the registry does not hold. */
  notice: AppStateNotice | null;
  sections: ProfileSection[];
}

export interface ProfileViewInput {
  mode: ObservatoryMode | null;
  intent?: AppIntent | null;
  /**
   * Attach each statement's source. Defaults to the mode's own rule (only the
   * evidence lens shows them). A reader that wants to show its sources, such
   * as the Journey, asks for them without taking on any other part of that
   * lens: wording and status formatting stay the mode's own.
   */
  withProvenance?: boolean;
}

/** "AquaVeda v2" for a versioned record, the plain name otherwise. */
export function projectDisplayName(project: ProjectRecord): string {
  return project.version === undefined
    ? project.name
    : `${project.name} v${project.version}`;
}

function titleCase(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function sentenceCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function uniqueProjectNames(ids: readonly RegistryId[]): string {
  const names = ids.flatMap((id) => {
    const project = getProject(id);
    return project ? [project.name] : [];
  });
  return [...new Set(names)].join(", ");
}

/**
 * Build everything the Profile App renders, for one mode and one intent. Pure
 * and registry-backed: facts are read from the registry here, never stored. All
 * mode gating happens in this function, so a view never contains data its mode
 * should not show.
 */
export function buildProfileView({
  mode: requestedMode,
  intent,
  withProvenance,
}: ProfileViewInput): ProfileView {
  const mode = effectiveMode(requestedMode);
  const depth = profileDepthFor(mode);
  const profile = getProfile();
  const { anatomy } = depth;

  const authored = (source: string): Provenance | undefined =>
    (withProvenance ?? anatomy) ? { kind: "AUTHORED", ref: source } : undefined;
  const registry = (ref: string): Provenance | undefined =>
    (withProvenance ?? anatomy) ? { kind: "REGISTRY", ref } : undefined;

  const toLesson = (lesson: ProfileLesson): LessonItem => ({
    id: lesson.id,
    text: `${lesson.subject} ${lesson.verb}: ${lesson.lesson}`,
    projectIds: lesson.projectIds,
    provenance: authored(lesson.source),
  });

  const allLessons = profile.lessons.map(toLesson);

  const buildFocus = (): {
    focus: ProfileFocus | null;
    notice: AppStateNotice | null;
  } => {
    const target = intent?.target;
    if (!target) return { focus: null, notice: null };

    if (target.kind === "project") {
      const project = getProject(target.id);
      if (project) {
        const step = profile.scopeSteps.find((s) =>
          s.projectIds.includes(project.id),
        );
        return {
          focus: {
            kind: "project",
            projectId: project.id,
            name: projectDisplayName(project),
            engineeringIdentity: project.engineeringIdentity,
            lessons: allLessons.filter((l) =>
              l.projectIds.includes(project.id),
            ),
            scope: step && { level: step.level, concern: step.concern },
          },
          notice: null,
        };
      }
    }

    // Profile renders project links only. A shell that honors `accepts` never
    // sends anything else; if one arrives anyway, say so rather than drop it.
    return {
      focus: null,
      notice:
        target.kind === "project"
          ? describeAppState("not-found", "project")
          : {
              kind: "not-found",
              message: `Profile does not show ${target.kind} links.`,
            },
    };
  };

  const principles = (): ProfileSection => ({
    id: "principles",
    identity: {
      name: profile.engineeringIdentity.name,
      status: profile.engineeringIdentity.status,
      note: IDENTITY_CANDIDATE_NOTE,
      provenance: authored(profile.engineeringIdentity.source),
    },
    distinction: {
      text: profile.engineeringIdentity.distinction,
      provenance: authored(profile.engineeringIdentity.source),
    },
    separations: profile.separations.map((separation) => ({
      id: separation.id,
      text: `${sentenceCase(separation.from)} does not become ${separation.into}.`,
      provenance: authored(separation.source),
    })),
    lessons:
      depth.lessonLimit === null
        ? allLessons
        : allLessons.slice(0, depth.lessonLimit),
    totalLessons: allLessons.length,
  });

  const progression = (): ProfileSection => {
    const families = new Map<string, ProjectRecord[]>();
    for (const project of getProjects()) {
      if (project.version === undefined) continue;
      families.set(project.name, [
        ...(families.get(project.name) ?? []),
        project,
      ]);
    }

    return {
      id: "progression",
      chains: [...families.entries()]
        .filter(([, versions]) => versions.length > 1)
        .map(([name, versions]) => ({
          name,
          versions: [...versions]
            .sort((a, b) => (a.version ?? 0) - (b.version ?? 0))
            .map((project) => ({
              id: project.id,
              name: projectDisplayName(project),
              version: project.version ?? 0,
              status: anatomy ? project.status : titleCase(project.status),
              summary: project.summary,
              provenance: registry("project.version · project.status"),
            })),
        })),
      scope: profile.scopeSteps.map((step) => ({
        id: step.id,
        level: step.level,
        concern: step.concern,
        projectName: uniqueProjectNames(step.projectIds),
        projectIds: step.projectIds,
        provenance: authored(step.source),
      })),
      candidates: profile.candidates.map((candidate) => ({
        id: candidate.id,
        name: candidate.name,
        note: candidate.note,
        provenance: authored(candidate.source),
      })),
    };
  };

  const direction = (): ProfileSection => {
    const toItem = (project: ProjectRecord, status: string): DirectionItem => ({
      id: project.id,
      name: projectDisplayName(project),
      engineeringIdentity: project.engineeringIdentity,
      provenance: registry(`project.status = ${status}`),
    });
    const projects = getProjects();
    return {
      id: "direction",
      active: projects
        .filter((project) => project.status === "ACTIVE")
        .map((project) => toItem(project, "ACTIVE")),
      planned: projects
        .filter((project) => project.status === "PLANNED")
        .map((project) => toItem(project, "PLANNED")),
    };
  };

  const recognition = (): ProfileSection => ({
    id: "recognition",
    items: profile.achievements.map((achievement) => ({
      id: achievement.id,
      label: achievement.label,
      since: achievement.since,
      provenance: authored(achievement.source),
    })),
  });

  const contributions = (): ProfileSection => ({
    id: "contributions",
    items: profile.contributions.map((contribution) => ({
      id: contribution.id,
      label: contribution.label,
      kind: contribution.kind,
      since: contribution.since,
      href: contribution.href,
      provenance: authored(contribution.source),
    })),
  });

  const node = (): ProfileSection => {
    const via = new Map<RegistryId, Set<string>>();
    const note = (ids: readonly RegistryId[], reason: string) => {
      for (const id of ids) {
        via.set(id, (via.get(id) ?? new Set()).add(reason));
      }
    };
    for (const lesson of profile.lessons) note(lesson.projectIds, "lesson");
    for (const step of profile.scopeSteps) note(step.projectIds, "scope step");
    for (const project of getProjects()) {
      if (project.status === "ACTIVE" || project.status === "PLANNED") {
        note([project.id], "direction");
      }
    }

    const references: NodeReference[] = [...via.entries()].flatMap(
      ([id, reasons]) => {
        const project = getProject(id);
        return project
          ? [
              {
                kind: "project" as const,
                id,
                name: projectDisplayName(project),
                via: [...reasons].sort(),
              },
            ]
          : [];
      },
    );

    return {
      id: "node",
      kind: "Authored profile. Not a registry node.",
      note: "These are profile-local references, not graph edges. Relationship types are owned by the graph.",
      references,
    };
  };

  const builders: Record<ProfileSectionId, () => ProfileSection> = {
    node,
    progression,
    journey: () => ({ id: "journey" }),
    principles,
    direction,
    contributions,
    recognition,
    links: () => ({
      id: "links",
      links: PROFILE_LINKS.map((link) => ({
        id: link.id,
        label: link.label,
        href: link.href,
        provenance: authored(link.source),
      })),
    }),
  };

  const { focus, notice } = buildFocus();

  return {
    mode,
    label: depth.label,
    lens: depth.lens,
    anatomy,
    identity: {
      name: profile.name,
      degree: profile.education.degree,
      institution: profile.education.institution,
      graduating: profile.education.graduating,
      provenance: authored(profile.education.source),
    },
    focus,
    notice,
    sections: depth.sections.map((id) => builders[id]()),
  };
}
