import { getProject } from "@/data/registry/store";
import { projectLabel } from "@/features/projects/portfolio";
import {
  buildProfileView,
  type ChainItem,
  type Provenance,
  type ProfileSection,
  type ProfileView,
} from "@/features/profile/view-model";

/** One sentence of the story, with what it rests on. */
export interface Statement {
  text: string;
  /** Where this sentence comes from. Never borrowed from a neighbour. */
  source?: Provenance;
}

export interface JourneyProject {
  id: string;
  name: string;
}

/** Somewhere the reader can go next, by the shell command that opens it. */
export interface JourneyDestination {
  commandId: string;
  label: string;
}

/**
 * One chapter of the Journey. Every statement is read from the Profile view
 * (authored statements and registry facts) and keeps its own source: a
 * chapter never lends one source to words it does not support. No dates are
 * added, and the order is the owner's scope progression (Master Context v2
 * §5.2), which is by abstraction, not by time.
 */
export interface JourneyChapter {
  id: string;
  kind: "opening" | "scope" | "closing";
  /** Small label above the title. */
  eyebrow: string;
  title: Statement;
  /** The statement the chapter turns on. */
  body?: Statement;
  /** What the project taught, in the owner's words. */
  lessons: Statement[];
  /** Registry version chain, when the chapter's project has one. */
  versions: (Pick<ChainItem, "id" | "name" | "status"> & Statement)[];
  /** The registry projects the chapter is about. */
  projects: JourneyProject[];
  /** Short caveat to keep next to the statement, such as "Candidate". */
  caveat?: string;
  /** Names to list, such as what is active now. */
  lists: { heading: string; items: Statement[] }[];
  /** Page copy that frames the chapter. Not a claim about the work. */
  framing: string[];
  /** Where the story ends up. Only the closing chapter has any. */
  destinations: JourneyDestination[];
}

/**
 * Page copy, not content: it says what kind of story this is, so the word
 * "Journey" is not mistaken for a timeline. Proposed in review; the owner
 * approves the wording.
 */
export const JOURNEY_FRAMING = [
  "An exploration of how the scope of my engineering work expanded, from individual application decisions to broader systems and engineering principles.",
  "This is a progression of engineering concerns, not a chronological timeline.",
] as const;

/** Where a finished reader can go. Each is offered only if it exists. */
const DESTINATIONS: JourneyDestination[] = [
  { commandId: "projects.open", label: "Browse the projects" },
  { commandId: "discover.open", label: "Search by technology" },
  { commandId: "profile.open", label: "Read the Profile" },
];

type Section<Id extends ProfileSection["id"]> = Extract<
  ProfileSection,
  { id: Id }
>;

const sentenceCase = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

const statement = (text: string, source?: Provenance): Statement => ({
  text,
  source,
});

const EMPTY = {
  lessons: [],
  versions: [],
  projects: [],
  lists: [],
  framing: [] as string[],
  destinations: [] as JourneyDestination[],
};

/**
 * Builds the chapters from a Profile view. A view with sections missing gives
 * fewer chapters, never an error and never invented ones.
 */
export function buildJourney(
  view: ProfileView = buildProfileView({
    mode: "explorer",
    intent: null,
    withProvenance: true,
  }),
): JourneyChapter[] {
  const find = <Id extends ProfileSection["id"]>(id: Id) =>
    view.sections.find((section): section is Section<Id> => section.id === id);

  const principles = find("principles");
  const progression = find("progression");
  const direction = find("direction");

  const chapters: JourneyChapter[] = [];

  if (principles) {
    chapters.push({
      ...EMPTY,
      id: "identity",
      kind: "opening",
      eyebrow: "The identity",
      title: statement(
        principles.identity.name,
        principles.identity.provenance,
      ),
      body: statement(
        principles.distinction.text,
        principles.distinction.provenance,
      ),
      caveat: principles.identity.note,
      framing: [...JOURNEY_FRAMING],
    });
  }

  if (progression) {
    const chainVersions = progression.chains.flatMap((chain) => chain.versions);
    progression.scope.forEach((step, index) => {
      const ids = new Set<string>(step.projectIds);
      chapters.push({
        ...EMPTY,
        id: step.id,
        kind: "scope",
        eyebrow: `Chapter ${index + 1} · ${step.level}`,
        title: statement(sentenceCase(step.concern), step.provenance),
        body: statement(step.projectName, step.provenance),
        lessons: (principles?.lessons ?? [])
          .filter((lesson) => lesson.projectIds.some((id) => ids.has(id)))
          .map((lesson) => statement(lesson.text, lesson.provenance)),
        versions: chainVersions
          .filter((version) => ids.has(version.id))
          .map((version) => ({
            id: version.id,
            name: version.name,
            status: version.status,
            ...statement(version.summary, version.provenance),
          })),
        projects: step.projectIds.flatMap((id) => {
          const project = getProject(id);
          return project ? [{ id, name: projectLabel(project) }] : [];
        }),
      });
    });
  }

  const candidate = progression?.candidates[0];
  const lists = [
    {
      heading: "Candidate pattern",
      items: candidate ? [statement(candidate.name, candidate.provenance)] : [],
    },
    {
      heading: "Active",
      items: (direction?.active ?? []).map((item) =>
        statement(item.name, item.provenance),
      ),
    },
    {
      heading: "Planned",
      items: (direction?.planned ?? []).map((item) =>
        statement(item.name, item.provenance),
      ),
    },
  ].filter((list) => list.items.length > 0);

  if (principles || candidate || lists.length > 0) {
    chapters.push({
      ...EMPTY,
      id: "now",
      kind: "closing",
      eyebrow: "Where the work is now",
      // The thread that runs through the chapters: the opening's own words.
      title: statement(
        principles?.identity.name ?? candidate?.name ?? "Current direction",
        principles?.identity.provenance ?? candidate?.provenance,
      ),
      body: principles
        ? statement(
            principles.distinction.text,
            principles.distinction.provenance,
          )
        : candidate && statement(candidate.note, candidate.provenance),
      caveat: principles?.identity.note,
      lists,
      destinations: DESTINATIONS,
    });
  }

  return chapters;
}
