import type { VerificationReference } from "@/data/certifications/types";

/**
 * The single list of verification links. Add a reference here, then point a
 * credential's `verification.referenceId` at it. Links are added only after
 * confirming that they resolve to the credential.
 */
export const VERIFICATION_REFERENCES: readonly VerificationReference[] =
  Object.freeze([
    {
      id: "sih-2024-certificate",
      label: "SIH 2024 Software Grand Finale participation certificate",
      url: "https://drive.google.com/file/d/139ZzkT9hDtwP8b4AkRgVIGYmCNS74aP1/view",
      credentialId: "SIH Team ID 31721 · Alter Dime · Problem Statement 1690",
    },
  ]);
