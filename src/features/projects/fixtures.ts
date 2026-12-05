import type {
  ConstraintRecord,
  ObservationRecord,
  ProjectRecord,
  TradeoffRecord,
} from "@/data/registry/types";
import type { ProjectViewSources } from "@/features/projects/sources";

/** Test fixtures only. Never imported by application code. */
interface FixtureData {
  projects: ProjectRecord[];
  constraints?: ConstraintRecord[];
  tradeoffs?: TradeoffRecord[];
  observations?: ObservationRecord[];
}

/** Mirrors the canonical store: ownership by "<projectId>:" id prefix. */
export function makeSources(data: FixtureData): ProjectViewSources {
  const {
    projects,
    constraints = [],
    tradeoffs = [],
    observations = [],
  } = data;
  const owned = <T extends { id: string }>(items: T[], projectId: string) =>
    items.filter((item) => item.id.startsWith(`${projectId}:`));

  return {
    getProject: (id) => projects.find((project) => project.id === id),
    getConstraintsByProject: (id) => owned(constraints, id),
    getTradeoffsByProject: (id) => owned(tradeoffs, id),
    getObservationsByProject: (id) =>
      observations.filter(
        (observation) => observation.primarySubject.id === id,
      ),
  };
}

export const project = (
  overrides: Partial<ProjectRecord> = {},
): ProjectRecord => ({
  id: "atlas",
  name: "Atlas",
  summary: "A fixture project.",
  type: "APPLICATION",
  status: "ACTIVE",
  ...overrides,
});

export const tradeoff = (
  n: number,
  overrides: Partial<TradeoffRecord> = {},
): TradeoffRecord => ({
  id: `atlas:tradeoff-${n}`,
  name: `Decision ${n}`,
  summary: `Summary of decision ${n}.`,
  rationale: `Rationale for decision ${n}.`,
  exchange: { gained: "RELIABILITY", sacrificed: "PERFORMANCE" },
  status: "ACCEPTED",
  ...overrides,
});

export const constraint = (
  n: number,
  overrides: Partial<ConstraintRecord> = {},
): ConstraintRecord => ({
  id: `atlas:constraint-${n}`,
  name: `Constraint ${n}`,
  summary: `Summary of constraint ${n}.`,
  type: "PLATFORM",
  platform: "Render free tier",
  limit: "512 MB",
  ...overrides,
});

export const observation = (
  n: number,
  overrides: Partial<ObservationRecord> = {},
): ObservationRecord => ({
  id: `obs-${n}`,
  type: "runtime_signal",
  primarySubject: { type: "Project", id: "atlas" },
  observer: { type: "ENGINE", id: "audit-engine" },
  timestamp: `2026-0${n}-01T00:00:00Z`,
  scope: "project:atlas",
  provenance: {
    origin: "ci",
    collectionMethod: "SYSTEM_AUDIT",
    generatedBy: { type: "ENGINE", id: "audit-engine" },
  },
  metadata: { latencyMs: 12 },
  ...overrides,
});

/** A project with five decisions, four constraints and three observations. */
export const populatedSources = () =>
  makeSources({
    projects: [project()],
    tradeoffs: [1, 2, 3, 4, 5].map((n) => tradeoff(n)),
    constraints: [1, 2, 3, 4].map((n) => constraint(n)),
    observations: [1, 2, 3].map((n) => observation(n)),
  });
