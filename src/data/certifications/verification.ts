import type { VerificationReference } from "@/data/certifications/types";

/**
 * The single list of verification links. Add a reference here, then point a
 * credential's `verification.referenceId` at it. Add only links that have
 * been opened and confirmed to show the credential; none are held yet, so
 * every credential currently reads as unverified.
 */
export const VERIFICATION_REFERENCES: readonly VerificationReference[] =
  Object.freeze([]);
