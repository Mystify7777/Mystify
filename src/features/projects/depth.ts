import type { ObservatoryMode } from "@/state/use-observatory-store";

export type VisualizationLens = "summary" | "constellation" | "structure";

/**
 * How much of the same underlying project truth each mode reveals.
 *
 * Mode changes presentation and depth, never the data. Engineer-only anatomy
 * (registry identifiers, raw enum codes, typed constraint fields, observation
 * provenance) is gated here, in one place, so no component decides it ad hoc.
 */
export interface ModeDepth {
  lens: VisualizationLens;
  /** Registry identifiers and raw enum codes. Engineer only. */
  anatomy: boolean;
  decisions: {
    /** null = show all. */
    limit: number | null;
    rationale: boolean;
    status: boolean;
  };
  constraints: {
    limit: number | null;
    /** platform, deadline, skill area, jurisdiction, limit */
    typedFields: boolean;
  };
  evidence: {
    /** Recruiter sees a count; Explorer a summary; Engineer full records. */
    observations: "count" | "summary" | "full";
    deploymentDetail: boolean;
    repositoryDetail: boolean;
  };
  evolution: {
    summaries: boolean;
  };
}

export const MODE_DEPTH: Readonly<Record<ObservatoryMode, ModeDepth>> = {
  recruiter: {
    lens: "summary",
    anatomy: false,
    decisions: { limit: 3, rationale: false, status: false },
    constraints: { limit: 3, typedFields: false },
    evidence: {
      observations: "count",
      deploymentDetail: false,
      repositoryDetail: false,
    },
    evolution: { summaries: false },
  },
  explorer: {
    lens: "constellation",
    anatomy: false,
    decisions: { limit: null, rationale: true, status: true },
    constraints: { limit: null, typedFields: false },
    evidence: {
      observations: "summary",
      deploymentDetail: true,
      repositoryDetail: false,
    },
    evolution: { summaries: true },
  },
  engineer: {
    lens: "structure",
    anatomy: true,
    decisions: { limit: null, rationale: true, status: true },
    constraints: { limit: null, typedFields: true },
    evidence: {
      observations: "full",
      deploymentDetail: true,
      repositoryDetail: true,
    },
    evolution: { summaries: true },
  },
};

/** The most bounded depth is the safe default when no mode is selected. */
export const DEFAULT_MODE: ObservatoryMode = "recruiter";
