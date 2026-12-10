import {
  describeAppState,
  effectiveMode,
  type AppStateNotice,
} from "@/components/shell/apps/registry";
import type {
  AppIntent,
  TraversalTarget,
} from "@/components/shell/apps/contract";
import { getProjects } from "@/data/registry/store";
import type { ProjectRecord, RegistryId } from "@/data/registry/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { LAB_DEPTH, type LabDepth, type LabLens } from "@/features/lab/depth";
import {
  LAB_LANES,
  LAB_STATE_LABELS,
  isExperimental,
  isLabWork,
  labStateOf,
  laneOf,
  type LabLaneId,
  type LabState,
} from "@/features/lab/lab-state";
import { buildEvolutionChain } from "@/features/projects/evolution";
import { PROJECT_STATUS_LABELS, formatDate } from "@/features/projects/format";
import {
  describeDeployment,
  projectLabel,
} from "@/features/projects/portfolio";
import {
  registrySources,
  type ProjectViewSources,
} from "@/features/projects/sources";

/** The registry reads the Lab needs. Injectable so tests can supply fixtures. */
export interface LabSources extends ProjectViewSources {
  getProjects(): readonly ProjectRecord[];
}

export const labSources: LabSources = { ...registrySources, getProjects };

export interface LabLineageRef {
  id: RegistryId;
  label: string;
  state: LabState;
  stateLabel: string;
}

export interface LabLineageNode extends LabLineageRef {
  isCurrent: boolean;
}

export interface LabAnatomy {
  identifier: RegistryId;
  statusCode: string;
  typeCode: string;
  deployment: string;
  constraints: string[];
  tradeoffs: string[];
  observations: string[];
}

export interface LabItem {
  id: RegistryId;
  /** A pointer back to the project, never a copy of it. */
  target: TraversalTarget;
  label: string;
  state: LabState;
  stateLabel: string;
  /** The registry's own wording, shown beside the Lab's state. */
  statusLabel: string;
  experimental: boolean;
  entryQuestion: string | null;
  engineeringIdentity: string | null;
  /** Recorded version links, stated as recorded. Every mode. */
  succeeds: LabLineageRef | null;
  succeededBy: LabLineageRef | null;
  /** Explorer and Engineer only. */
  summary: string | null;
  thesis: string | null;
  deployment: string | null;
  lastActivity: string | null;
  deferral: { since: string | null; revivalCondition: string | null } | null;
  lineage: LabLineageNode[] | null;
  linked: {
    constraints: number;
    tradeoffs: number;
    observations: number;
  } | null;
  anatomy: LabAnatomy | null;
}

export interface LabLane {
  id: LabLaneId;
  title: string;
  description: string;
  /** Exact registry rule. Engineer only. */
  rule: string | null;
  items: LabItem[];
  emptyMessage: string;
}

export interface LabFocus {
  item: LabItem;
  /** False when the project is real but is not Lab work (for example, completed). */
  inLab: boolean;
  /** Why it is not listed in the lanes, when it is not. */
  outsideLabNote: string | null;
}

export interface LabView {
  mode: ObservatoryMode;
  label: string;
  lens: LabLens;
  anatomy: boolean;
  lanes: LabLane[];
  /** Count of listed Lab items across all lanes. */
  total: number;
  /** Where finished work lives, so its absence here is not a silent omission. */
  elsewhere: { implemented: number } | null;
  focus: LabFocus | null;
  notice: AppStateNotice | null;
}

export interface LabViewInput {
  mode: ObservatoryMode | null;
  intent?: AppIntent | null;
}

function lineageRef(
  sources: Pick<LabSources, "getProject">,
  id: RegistryId | null | undefined,
): LabLineageRef | null {
  if (!id) return null;
  const record = sources.getProject(id);
  if (!record) return null;
  const state = labStateOf(record);
  return {
    id: record.id,
    label: projectLabel(record),
    state,
    stateLabel: LAB_STATE_LABELS[state],
  };
}

function toItem(
  project: ProjectRecord,
  depth: LabDepth,
  sources: LabSources,
): LabItem {
  const state = labStateOf(project);

  const chain = depth.detail ? buildEvolutionChain(project, sources) : null;
  const lineage = chain
    ? chain.flatMap((node) => {
        const record = sources.getProject(node.id);
        if (!record) return [];
        const nodeState = labStateOf(record);
        return [
          {
            id: record.id,
            label: projectLabel(record),
            state: nodeState,
            stateLabel: LAB_STATE_LABELS[nodeState],
            isCurrent: node.isCurrent,
          },
        ];
      })
    : null;

  const constraints = sources.getConstraintsByProject(project.id);
  const tradeoffs = sources.getTradeoffsByProject(project.id);
  const observations = sources.getObservationsByProject(project.id);
  const hasLinked =
    constraints.length + tradeoffs.length + observations.length > 0;

  const deferral =
    depth.detail && state === "deferred"
      ? {
          since: project.dormantSince ? formatDate(project.dormantSince) : null,
          revivalCondition: project.revivalCondition ?? null,
        }
      : null;

  return {
    id: project.id,
    target: { kind: "project", id: project.id },
    label: projectLabel(project),
    state,
    stateLabel: LAB_STATE_LABELS[state],
    statusLabel: PROJECT_STATUS_LABELS[project.status],
    experimental: isExperimental(project),
    entryQuestion: project.entryQuestion ?? null,
    engineeringIdentity: project.engineeringIdentity ?? null,
    succeeds: lineageRef(sources, project.predecessor),
    succeededBy: lineageRef(sources, project.successor),
    summary: depth.detail ? project.summary : null,
    thesis: depth.detail ? (project.thesis ?? null) : null,
    deployment: depth.detail ? describeDeployment(project) : null,
    lastActivity:
      depth.detail && project.lastActivityAt
        ? formatDate(project.lastActivityAt)
        : null,
    deferral:
      deferral && (deferral.since || deferral.revivalCondition)
        ? deferral
        : null,
    lineage,
    // Counts appear only when something is recorded, so no mode pads a
    // project with an empty "0 constraints" line. Engineer shows the zero
    // explicitly in its anatomy instead.
    linked:
      depth.linkedRecords === "counts" && hasLinked
        ? {
            constraints: constraints.length,
            tradeoffs: tradeoffs.length,
            observations: observations.length,
          }
        : null,
    anatomy: depth.anatomy
      ? {
          identifier: project.id,
          statusCode: project.status,
          typeCode: project.type,
          deployment: describeDeployment(project),
          constraints: constraints.map((record) => record.name),
          tradeoffs: tradeoffs.map((record) => record.name),
          observations: observations.map(
            (record) => record.observation ?? record.type,
          ),
        }
      : null,
  };
}

/**
 * Build everything the Lab renders, for one mode and one intent. Pure and
 * registry-backed: state is read from the registry here and never stored, and
 * all mode gating happens in this function so a view never carries data its
 * mode should not show. The Lab links to projects; it does not restate them.
 */
export function buildLabView(
  { mode: requestedMode, intent }: LabViewInput,
  sources: LabSources = labSources,
): LabView {
  const mode = effectiveMode(requestedMode);
  const depth = LAB_DEPTH[mode];
  const projects = sources.getProjects();

  const byLane = new Map<LabLaneId, ProjectRecord[]>();
  for (const project of projects) {
    const lane = laneOf(project);
    if (lane) byLane.set(lane, [...(byLane.get(lane) ?? []), project]);
  }

  const lanes: LabLane[] = LAB_LANES.flatMap((spec) => {
    const members = byLane.get(spec.id) ?? [];
    if (members.length === 0 && !depth.showEmptyLanes) return [];
    return [
      {
        id: spec.id,
        title: spec.title,
        description: spec.description,
        rule: depth.anatomy ? spec.rule : null,
        items: members.map((project) => toItem(project, depth, sources)),
        emptyMessage: spec.emptyMessage,
      },
    ];
  });

  const buildFocus = (): {
    focus: LabFocus | null;
    notice: AppStateNotice | null;
  } => {
    const target = intent?.target;
    if (!target) return { focus: null, notice: null };

    if (target.kind !== "project") {
      return {
        focus: null,
        notice: {
          kind: "not-found",
          message: `Lab does not show ${target.kind} links.`,
        },
      };
    }

    const project = sources.getProject(target.id);
    if (!project) {
      return { focus: null, notice: describeAppState("not-found", "project") };
    }

    const inLab = isLabWork(project);
    return {
      focus: {
        item: toItem(project, depth, sources),
        inLab,
        outsideLabNote: inLab
          ? null
          : `Not Lab work: its registry status is ${PROJECT_STATUS_LABELS[project.status]}. It is shown here as part of a lineage.`,
      },
      notice: null,
    };
  };

  const { focus, notice } = buildFocus();
  const implemented = projects.filter(
    (project) => !isLabWork(project) && project.status === "COMPLETED",
  ).length;

  return {
    mode,
    label: depth.label,
    lens: depth.lens,
    anatomy: depth.anatomy,
    lanes,
    total: lanes.reduce((sum, lane) => sum + lane.items.length, 0),
    elsewhere: depth.detail && implemented > 0 ? { implemented } : null,
    focus,
    notice,
  };
}
