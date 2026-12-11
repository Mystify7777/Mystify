import type { RegistryId } from "@/data/registry/types";

/**
 * Profile content is AUTHORED: statements the owner already wrote, each with
 * the document section it came from. It is kept apart from REGISTRY facts,
 * which the Profile App derives at render time and never copies here.
 *
 * Nothing in this module may be composed by the app. If a statement has no
 * source, it does not belong here.
 */

export interface Sourced {
  /** Where the owner wrote this, e.g. "Master Context v2 §5.3". */
  readonly source: string;
}

export interface ProfileEducation extends Sourced {
  readonly degree: string;
  readonly institution: string;
  readonly graduating: number;
}

export interface ProfileAchievement extends Sourced {
  readonly id: string;
  readonly label: string;
  /** Year it began, when the source gives one. */
  readonly since?: number;
}

/**
 * Open-source and community work, kept apart from general recognition. Only
 * record what a source document states: no PR counts, merge counts, impact
 * claims or dates the source does not give. Add a link or repository only once
 * it has been verified.
 */
export interface ProfileContribution extends Sourced {
  readonly id: string;
  readonly label: string;
  readonly kind: "community-program" | "open-source";
  /** Year it began, when the source gives one. */
  readonly since?: number;
  /** Verified public link to the contribution itself. Omit until confirmed. */
  readonly href?: string;
}

/** One thing the engineering identity keeps from turning into another. */
export interface ProfileSeparation extends Sourced {
  readonly id: string;
  readonly from: string;
  readonly into: string;
}

/** What a project taught (or teaches). */
export interface ProfileLesson extends Sourced {
  readonly id: string;
  /** Registry projects this lesson is about. Must all exist. */
  readonly projectIds: readonly RegistryId[];
  /** The name the owner used for the subject, e.g. "AquaVeda". */
  readonly subject: string;
  readonly verb: "taught" | "teaches";
  readonly lesson: string;
}

/** One step in how the scope of the work widened. Ordered by abstraction. */
export interface ProfileScopeStep extends Sourced {
  readonly id: string;
  readonly level: string;
  readonly concern: string;
  readonly projectIds: readonly RegistryId[];
}

/** A pattern the owner has noticed but that is not yet a registry node. */
export interface ProfileCandidate extends Sourced {
  readonly id: string;
  readonly name: string;
  readonly note: string;
}

/**
 * The name the owner gives their engineering identity. It is deliberately NOT
 * a reference to a registry Pattern: the pattern is still DERIVED and, per the
 * PR #57 review, its derivation evidence is unresolved, so Profile presents it
 * as a candidate.
 * `status` is a literal so it cannot be set to "confirmed" by accident. When
 * the registry confirms the pattern, replace this with a registry reference.
 */
export interface ProfileIdentity extends Sourced {
  readonly name: string;
  readonly status: "candidate";
  /**
   * The owner's own account of what the identity is not, from the same source
   * as the name. Kept apart from the Evidence Card's one-line principle.
   */
  readonly distinction: string;
}

export interface ProfileData {
  readonly name: string;
  readonly education: ProfileEducation;
  readonly engineeringIdentity: ProfileIdentity;
  readonly separations: readonly ProfileSeparation[];
  readonly lessons: readonly ProfileLesson[];
  readonly scopeSteps: readonly ProfileScopeStep[];
  readonly candidates: readonly ProfileCandidate[];
  readonly achievements: readonly ProfileAchievement[];
  readonly contributions: readonly ProfileContribution[];
}
