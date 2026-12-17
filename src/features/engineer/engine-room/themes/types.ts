import type { RegistryId } from "@/data/registry/types";
import type { EvidenceLink } from "../investigation/types";

/**
 * A theme is one engineering question asked of several projects. The question,
 * principle and lessons are an authored reading; what each project does is read
 * from its source at a pinned revision. Themes refer to projects and
 * investigations by id and never copy their facts.
 */
export interface ThemeExample {
  /** Stable: `<theme id>/<project id>`. */
  id: string;
  projectId: RegistryId;
  heading: string;
  /** What this project does differently from the others in the theme. */
  difference: string;
  /** Verified in source: each line is supported by the evidence links. */
  points: string[];
  revision: string;
  evidence: EvidenceLink[];
  story: EvidenceLink;
  limits: string[];
  /** An existing Engine Room investigation that goes deeper. */
  investigationId?: string;
}

export interface Theme {
  id: string;
  question: string;
  context: string;
  principle: string;
  reasoning: string;
  examples: ThemeExample[];
  lessons: string[];
  /** What the evidence does not show. */
  gaps: string[];
}
