import type { RegistryId } from "@/data/registry/types";

/**
 * Credential content is AUTHORED: statements the owner already wrote, each
 * with the document section it came from. A credential is an external claim
 * (an issuer says it happened), so the Observatory records it and never
 * derives it. If a statement has no source, it does not belong here.
 */

export type CredentialKind =
  "certification" | "award" | "competition" | "contributor";
// No entry uses "certification", "award" or "contributor" yet; the kinds exist
// so a verified one can be added without reshaping the model.

/**
 * Verification is a separate layer from the claim itself. `verified` requires
 * a reference in the central list (see verification.ts); `unverified` means no
 * public reference has been supplied. Neither state says the claim is false.
 */
export type CredentialVerification =
  | { readonly state: "verified"; readonly referenceId: string }
  | { readonly state: "unverified" };

export interface Credential {
  readonly id: string;
  readonly kind: CredentialKind;
  readonly name: string;
  /** The issuing program as the source names it. Required: no issuer, no credential. */
  readonly issuer: { readonly name: string };
  /** What the source says was achieved, e.g. "Finalist". Omit if it says none. */
  readonly outcome?: string;
  /** Year it happened, when the source gives one. */
  readonly year?: number;
  /** Year it began, for ongoing participation, when the source gives one. */
  readonly since?: number;
  /**
   * Standing as reported by the issuer. Set only from an issuer record; the
   * Observatory observes it and never adjudicates. Omit when not known.
   */
  readonly standing?: "ACTIVE" | "EXPIRED" | "REVOKED";
  readonly verification: CredentialVerification;
  /** Registry projects this credential is documented as relating to. May be empty. */
  readonly projectIds: readonly RegistryId[];
  /** Where the owner wrote this, e.g. "Master Context v2 · Appendix". */
  readonly source: string;
}

/** One centrally held verification link. Credentials point here by id. */
export interface VerificationReference {
  readonly id: string;
  readonly label: string;
  readonly url: string;
  /** Credential or certificate ID shown by the issuer, when there is one. */
  readonly credentialId?: string;
}
