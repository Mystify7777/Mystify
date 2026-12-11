import {
  getObservation,
  getPatterns,
  getProjects,
} from "@/data/registry/store";
import type {
  ObservationRecord,
  PatternRecord,
  ProjectRecord,
  RegistryId,
} from "@/data/registry/types";
import { PROJECT_STATUS_LABELS } from "@/features/projects/format";
import {
  registrySources,
  type ProjectViewSources,
} from "@/features/projects/sources";

export const LEVELS = [
  "Structure",
  "State",
  "History",
  "Constraints",
  "Tradeoffs",
] as const;
export type Level = (typeof LEVELS)[number];

export interface EngineRoomSources extends ProjectViewSources {
  getProjects(): readonly ProjectRecord[];
  getPatterns(): readonly PatternRecord[];
  getObservation: typeof getObservation;
}

export const engineRoomSources: EngineRoomSources = {
  ...registrySources,
  getProjects,
  getPatterns,
  getObservation,
};

/** Set only where a record's own fields support it; everything else stays unclassified. */
export type Basis =
  | "Observed"
  | "Modeled"
  | "Authored decision"
  | "Intended architecture"
  | "Basis not recorded";

export interface Entry {
  id: string;
  title: string;
  basis: Basis;
  /** A null or undefined value is shown as "Not recorded", never filled in. */
  fields: [label: string, value: string | null | undefined][];
}

const list = (values?: readonly string[]) =>
  values?.length ? values.join(", ") : null;

const observationBasis = (item: ObservationRecord): Basis => {
  switch (item.provenance?.collectionMethod) {
    case "MANUAL":
    case "TRIGGERED":
    case "AMBIENT":
    case "SYSTEM_AUDIT":
      return "Observed";
    case "DERIVED":
      return "Modeled";
    default:
      return "Basis not recorded";
  }
};

const observationEntry = (item: ObservationRecord): Entry => ({
  id: item.id,
  title: item.observation ?? item.type,
  basis: observationBasis(item),
  fields: [
    ["When", item.occurred ?? item.timestamp],
    ["Context", item.context ?? item.scope],
    ["Evidence", list(item.evidence)],
    [
      "Provenance",
      item.provenance &&
        `${item.provenance.origin}, ${item.provenance.collectionMethod}`,
    ],
    ["Candidate discovery (unconfirmed)", item.candidateDiscovery],
  ],
});

export function inspect(
  project: ProjectRecord,
  level: Level,
  sources: EngineRoomSources,
): Entry[] {
  const entry = (
    id: string,
    title: string,
    fields: Entry["fields"],
    basis: Basis = "Basis not recorded",
  ): Entry => ({
    id,
    title,
    basis,
    fields,
  });

  switch (level) {
    case "Structure":
      return [
        entry(
          project.id,
          "Declared architecture",
          [
            ["Type", project.type],
            ["UI surface", project.uiSurface],
            ["API surface", project.apiSurface],
            ["Consumers", list(project.consumers)],
            ["Technologies", list(project.technologies)],
            ["Components and module boundaries", null],
          ],
          project.status === "PLANNED" ? "Intended architecture" : undefined,
        ),
      ];
    case "State":
      return [
        entry(project.id, "Registry state", [
          ["Status", PROJECT_STATUS_LABELS[project.status]],
          ["Last activity", project.lastActivityAt],
          ["Dormant since", project.dormantSince],
          ["Revival condition", project.revivalCondition],
          ["Completed", project.completedAt],
          ["Archived", project.archivedAt],
          ["Archive reason", project.archiveReason],
          [
            "Declared deployment",
            project.deployment &&
              `${project.deployment.platform}, ${project.deployment.environment}`,
          ],
          ["Live runtime state", "Unavailable. No telemetry is connected."],
        ]),
      ];
    case "History":
      return sources.getObservationsByProject(project.id).map(observationEntry);
    case "Constraints":
      return sources.getConstraintsByProject(project.id).map((item) =>
        entry(item.id, item.constraint ?? item.name, [
          ["Summary", item.summary],
          ["Type", item.type],
          ["Severity", item.severity],
          ["Nature", item.nature],
          ["Impact", item.impact],
          ["Response", item.response],
          ["Cost", item.cost],
          ["Status", item.status],
          ["Review", item.review],
        ]),
      );
    case "Tradeoffs":
      return sources.getTradeoffsByProject(project.id).map((item) =>
        entry(
          item.id,
          item.decision ?? item.name,
          [
            ["Summary", item.summary],
            ["Alternatives", list(item.alternatives)],
            ["Reason", item.reason ?? item.rationale],
            ["Gained", item.exchange?.gained],
            ["Sacrificed", item.exchange?.sacrificed],
            ["Cost", item.cost],
            ["Status", item.status],
          ],
          item.decision ? "Authored decision" : undefined,
        ),
      );
  }
}

/** Ownership is whatever the store says it is, so no id format is parsed here. */
const tradeoffOwner = (id: string, sources: EngineRoomSources) =>
  sources
    .getProjects()
    .find((project) =>
      sources.getTradeoffsByProject(project.id).some((item) => item.id === id),
    )?.id;

export interface PatternLink {
  label: string;
  projectId: RegistryId;
  level: Level;
}

/** Follows only links the pattern records; nothing is matched by name or theme. */
export function patternLinks(
  pattern: PatternRecord,
  sources: EngineRoomSources,
): PatternLink[] {
  const name = (id: string) => {
    const project = sources.getProject(id);
    if (!project) return null;
    return project.version === undefined
      ? project.name
      : `${project.name} v${project.version}`;
  };
  const link = (
    projectId: string | undefined,
    level: Level,
    what: string,
  ): PatternLink[] => {
    const owner = projectId && name(projectId);
    return owner ? [{ projectId, level, label: `${owner}: ${what}` }] : [];
  };

  return [
    ...(pattern.projects ?? []).flatMap((id) =>
      link(id, "Structure", "project"),
    ),
    ...(pattern.derivedFrom?.observations ?? []).flatMap((id) =>
      link(
        sources.getObservation(id)?.primarySubject.id,
        "History",
        `observation ${id}`,
      ),
    ),
    ...(pattern.derivedFrom?.tradeoffs ?? []).flatMap((id) =>
      link(tradeoffOwner(id, sources), "Tradeoffs", `tradeoff ${id}`),
    ),
  ];
}
