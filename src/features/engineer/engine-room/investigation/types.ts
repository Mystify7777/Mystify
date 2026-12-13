import type { RegistryId } from "@/data/registry/types";

/**
 * Investigations are authored walkthroughs of one engineering question, held
 * apart from registry data. They refer to a project by id and never copy its
 * facts. Every claim carries one of three labels, and none is ever "observed":
 * nothing here is runtime telemetry.
 */
export type ClaimBasis =
  | "Verified in source" // read in the cited file at the pinned revision
  | "Authored explanation" // the owner's reading, from the cited story
  | "Modeled"; // an explanation of the rules; nothing is executing

export interface EvidenceLink {
  label: string;
  href: string;
}

export interface InvestigationStep {
  id: string;
  name: string;
  basis: ClaimBasis;
  claim: string;
  detail: string[];
  evidence: EvidenceLink[];
}

/** One labelled value in a modeled frame. `tone` only styles; it never decides truth. */
export interface ModelFact {
  label: string;
  value: string;
}

/** A modeled list, such as stored sessions. `state` is machine-readable. */
export interface ModelList {
  label: string;
  emptyText: string;
  items: { id: string; text: string; state?: string }[];
}

export interface ModelFrame {
  id: string;
  title: string;
  facts: ModelFact[];
  lists?: ModelList[];
  note: string;
}

/** One ordering or outcome, stepped through frame by frame. A single frame is fine. */
export interface ModelScenario {
  id: string;
  name: string;
  frames: ModelFrame[];
}

export interface Investigation {
  id: string;
  projectId: RegistryId;
  title: string;
  question: string;
  /** Names of the two views, because each investigation asks a different kind of question. */
  views: { walkthrough: string; model: string };
  source: {
    repository: string;
    revision: string;
    revisionNote: string;
    story: EvidenceLink;
    /** Only when the date is known; it is never filled in. */
    storyReviewed?: string;
  };
  steps: InvestigationStep[];
  model: {
    caption: string;
    scenarios: ModelScenario[];
    /** The owner's takeaway. Shown as an authored explanation. */
    lesson?: string;
  };
  /** What was run for this investigation. No lines means nothing was. */
  verification: { ranOn?: string; lines: string[] };
  limits: string[];
}
