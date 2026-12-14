import type { Credential } from "@/data/certifications/types";

const MC = "Master Context v2";

/**
 * Authored credential content, in the owner's wording from Master Context v2.
 * Do not add an entry, date, rank, issuer or link that no source gives; add it
 * to the source first.
 *
 * Deliberately absent: formal certifications (none are documented);
 * Hacktoberfest, which lives in Profile contributions so the visitor sees one
 * record, not two; and the "500+ LeetCode problems" line, a self-reported
 * platform count with no issuer or reference that stays in Profile
 * recognition. Add a credential here only with its own source, and mark it
 * verified only once its link is in verification.ts.
 *
 * `projectIds` is empty: the SIH certificate and team details identify the
 * problem statement, but do not establish a relationship to a portfolio
 * project in the registry.
 */
export const credentials: readonly Credential[] = Object.freeze<Credential[]>([
  {
    id: "sih-2024",
    kind: "competition",
    name: "Smart India Hackathon 2024",
    issuer: { name: "Smart India Hackathon" },
    outcome: "Software Grand Finale Participant",
    year: 2024,
    verification: { state: "verified", referenceId: "sih-2024-certificate" },
    projectIds: [],
    source: `${MC} · Appendix`,
  },
]);
