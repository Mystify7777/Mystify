import {
  getObservation,
  getPatterns,
  getProjects,
} from "@/data/registry/store";
import type {
  DeploymentStatus,
  EvidenceBasis,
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
  | "Verified implementation"
  | "Intended architecture"
  | "Simulation"
  | "Basis not recorded";

const BASIS_FOR: Record<EvidenceBasis, Basis> = {
  AUTHORED_DECISION: "Authored decision",
  VERIFIED_IMPLEMENTATION: "Verified implementation",
  OBSERVED_RESULT: "Observed",
  INTENDED_ARCHITECTURE: "Intended architecture",
  SIMULATION: "Simulation",
};

/** Only what the record itself says; nothing is read out of its prose. */
const recordedBases = (evidenceBasis?: readonly EvidenceBasis[]): Basis[] =>
  evidenceBasis?.length
    ? evidenceBasis.map((item) => BASIS_FOR[item])
    : ["Basis not recorded"];

export const DEPLOYMENT_STATUS_LABELS: Record<DeploymentStatus, string> = {
  VERIFIED_LIVE: "Verified live",
  URL_RECORDED: "URL recorded, not checked",
  NOT_DEPLOYED: "Not deployed",
  NOT_APPLICABLE: "Not applicable",
  UNKNOWN: "Unknown",
};

export interface Entry {
  id: string;
  title: string;
  /** Every label that applies; "Basis not recorded" stands alone. */
  bases: Basis[];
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
  bases: [observationBasis(item)],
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

const repositoryLabel = (project: ProjectRecord) => {
  const { repository } = project;
  if (!repository || repository.host === "NONE") return null;
  return repository.owner && repository.repo
    ? `${repository.host} ${repository.owner}/${repository.repo}`
    : repository.host;
};

const deploymentLabel = (project: ProjectRecord) => {
  const { deployment } = project;
  if (!deployment) return null;
  const where = `${deployment.platform}, ${deployment.environment}`;
  return deployment.url ? `${where}: ${deployment.url}` : where;
};

export function inspect(
  project: ProjectRecord,
  level: Level,
  sources: EngineRoomSources,
): Entry[] {
  const entry = (
    id: string,
    title: string,
    fields: Entry["fields"],
    bases: Basis[] = ["Basis not recorded"],
  ): Entry => ({ id, title, bases, fields });
  const named = (id?: string | null) => {
    const found = id ? sources.getProject(id) : undefined;
    return found
      ? found.version === undefined
        ? found.name
        : `${found.name} v${found.version}`
      : null;
  };

  switch (level) {
    case "Structure": {
      const intended: Basis[] | undefined =
        project.status === "PLANNED" ? ["Intended architecture"] : undefined;
      return [
        entry(
          `${project.id}:architecture`,
          "Declared architecture",
          [
            ["Type", project.type],
            ["Category", project.category],
            ["UI surface", project.uiSurface],
            ["API surface", project.apiSurface],
            ["Consumers", list(project.consumers)],
            ["Technologies", list(project.technologies)],
            ["Components and module boundaries", null],
          ],
          intended,
        ),
        entry(
          `${project.id}:source`,
          "Source and deployment",
          [
            ["Repository", repositoryLabel(project)],
            ["Package manager", project.packageManager],
            ["Declared deployment", deploymentLabel(project)],
            [
              "Deployment status",
              project.deploymentStatus &&
                DEPLOYMENT_STATUS_LABELS[project.deploymentStatus],
            ],
          ],
          intended,
        ),
        ...(project.version === undefined &&
        !project.predecessor &&
        !project.successor
          ? []
          : [
              entry(
                `${project.id}:lineage`,
                "Lineage",
                [
                  [
                    "Version",
                    project.version === undefined
                      ? null
                      : `v${project.version}`,
                  ],
                  ["Earlier version", named(project.predecessor)],
                  ["Later version", named(project.successor)],
                ],
                intended,
              ),
            ]),
      ];
    }
    case "State":
      return [
        entry(`${project.id}:state`, "Registry state", [
          ["Status", PROJECT_STATUS_LABELS[project.status]],
          ["Last activity", project.lastActivityAt],
          ["Dormant since", project.dormantSince],
          ["Revival condition", project.revivalCondition],
          ["Completed", project.completedAt],
          ["Archived", project.archivedAt],
          ["Archive reason", project.archiveReason],
          [
            "Deployment status",
            project.deploymentStatus &&
              DEPLOYMENT_STATUS_LABELS[project.deploymentStatus],
          ],
          ["Live runtime state", "Unavailable. No telemetry is connected."],
        ]),
      ];
    case "History":
      return sources.getObservationsByProject(project.id).map(observationEntry);
    case "Constraints":
      return sources.getConstraintsByProject(project.id).map((item) =>
        entry(
          item.id,
          item.constraint ?? item.name,
          [
            ["Summary", item.summary],
            ["Type", item.type],
            ["Severity", item.severity],
            ["Nature", item.nature],
            ["Impact", item.impact],
            ["Response", item.response],
            ["Limit", item.limit],
            ["Cost", item.cost],
            ["Status", item.status],
            ["Review", item.review],
          ],
          recordedBases(item.evidenceBasis),
        ),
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
          item.evidenceBasis?.length
            ? recordedBases(item.evidenceBasis)
            : item.decision
              ? ["Authored decision"]
              : ["Basis not recorded"],
        ),
      );
  }
}

/**
 * Every rung for one project, as plain data. A missing value is `null` and
 * stays in the record, so "not recorded" is a stated fact rather than an
 * absence a reader has to infer.
 */
export function inspectionRecord(
  project: ProjectRecord,
  sources: EngineRoomSources,
) {
  return {
    schema: "mystify.engine-room/1",
    project: { id: project.id, name: project.name, version: project.version },
    levels: Object.fromEntries(
      LEVELS.map((level) => [
        level,
        inspect(project, level, sources).map((item) => ({
          id: item.id,
          title: item.title,
          bases: item.bases,
          fields: Object.fromEntries(
            item.fields.map(([label, value]) => [label, value ?? null]),
          ),
        })),
      ]),
    ),
  };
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
