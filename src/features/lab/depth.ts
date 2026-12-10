import { effectiveMode } from "@/components/shell/apps/registry";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export type LabLens = "summary" | "connected" | "anatomy";

export interface LabDepth {
  /** Heading for the lens. Naming may vary by mode; the facts never do. */
  readonly label: string;
  readonly lens: LabLens;
  /** Registry identifiers, raw status codes, lane rules. Engineer only. */
  readonly anatomy: boolean;
  /** Show a lane even when nothing qualifies, with the reason it is empty. */
  readonly showEmptyLanes: boolean;
  /** Summary, thesis, lineage chain, deferral detail, deployment, activity. */
  readonly detail: boolean;
  /** Linked constraints, tradeoffs and observations. */
  readonly linkedRecords: "none" | "counts" | "titles";
}

/**
 * The only place that decides what each mode shows of the Lab. Modes change
 * depth and naming, never which work exists or what state it is in (Schema
 * Law 02). With no mode selected the most bounded one applies.
 */
export const LAB_DEPTH: Readonly<Record<ObservatoryMode, LabDepth>> = {
  recruiter: {
    label: "Lab",
    lens: "summary",
    anatomy: false,
    showEmptyLanes: false,
    detail: false,
    linkedRecords: "none",
  },
  explorer: {
    label: "Lab",
    lens: "connected",
    anatomy: false,
    showEmptyLanes: true,
    detail: true,
    linkedRecords: "counts",
  },
  engineer: {
    label: "Lab node",
    lens: "anatomy",
    anatomy: true,
    showEmptyLanes: true,
    detail: true,
    linkedRecords: "titles",
  },
};

export function labDepthFor(mode: ObservatoryMode | null): LabDepth {
  return LAB_DEPTH[effectiveMode(mode)];
}
