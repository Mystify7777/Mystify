import { credentials } from "@/data/certifications/data";
import { VERIFICATION_REFERENCES } from "@/data/certifications/verification";
import type {
  Credential,
  VerificationReference,
} from "@/data/certifications/types";

export function getCredentials(): readonly Credential[] {
  return credentials;
}

export function getVerificationReference(
  id: string,
): VerificationReference | undefined {
  return VERIFICATION_REFERENCES.find((reference) => reference.id === id);
}

export function getVerificationReferences(): readonly VerificationReference[] {
  return VERIFICATION_REFERENCES;
}
