import { describe, expect, it } from "vitest";
import {
  getCredentials,
  getVerificationReferences,
} from "@/data/certifications/store";
import { getProfile } from "@/data/profile/store";
import { getProject } from "@/data/registry/store";

const credentials = getCredentials();
const references = getVerificationReferences();

describe("credential data", () => {
  it("gives every credential an id, issuer and source, with unique ids", () => {
    for (const c of credentials) {
      expect(c.id.trim(), JSON.stringify(c)).not.toBe("");
      expect(c.issuer.name.trim(), c.id).not.toBe("");
      expect(c.source.trim(), c.id).not.toBe("");
    }
    const ids = credentials.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("references only registry projects that exist", () => {
    for (const c of credentials) {
      for (const id of c.projectIds) expect(getProject(id), id).toBeDefined();
    }
  });

  it("treats a verified credential as one with a central reference, and nothing else as verified", () => {
    const known = new Set(references.map((r) => r.id));
    for (const c of credentials) {
      if (c.verification.state === "verified") {
        expect(known.has(c.verification.referenceId), c.id).toBe(true);
      } else {
        expect(Object.keys(c.verification)).toEqual(["state"]);
      }
    }
  });

  it("keeps verification links central, https and unique", () => {
    for (const r of references) {
      expect(r.url).toMatch(/^https:\/\//);
    }
    const ids = references.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(JSON.stringify(credentials)).not.toMatch(/https?:\/\//);
  });

  it("records SIH 2024 Grand Finale participation from the supplied certificate", () => {
    const sih = credentials.find((c) => c.id === "sih-2024")!;
    expect([sih.kind, sih.outcome, sih.year]).toEqual([
      "competition",
      "Software Grand Finale Participant",
      2024,
    ]);
    expect(sih.standing).toBeUndefined();
    expect(sih.projectIds).toEqual([]);
    expect(sih.verification).toEqual({
      state: "verified",
      referenceId: "sih-2024-certificate",
    });

    const reference = references.find(
      (r) => r.id === "sih-2024-certificate",
    )!;
    expect(reference.url).toContain("139ZzkT9hDtwP8b4AkRgVIGYmCNS74aP1");
    expect(reference.credentialId).toContain("31721");
    expect(reference.credentialId).toContain("Alter Dime");
  });

  it("does not duplicate Profile's contributions", () => {
    const profileIds = getProfile().contributions.map((c) => c.id);
    for (const c of credentials) expect(profileIds).not.toContain(c.id);
    expect(credentials.map((c) => c.name.toLowerCase())).not.toContain(
      "hacktoberfest",
    );
  });
});
