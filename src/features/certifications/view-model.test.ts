import { describe, expect, it } from "vitest";
import type { Credential } from "@/data/certifications/types";
import {
  ORIGIN_LABEL,
  UNVERIFIED_NOTE,
  buildCertificationsView,
} from "@/features/certifications/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

const verified: Credential = {
  id: "cert-a",
  kind: "certification",
  name: "Example Cert",
  issuer: { name: "Example Issuer" },
  year: 2025,
  verification: { state: "verified", referenceId: "ref-a" },
  projectIds: ["cybershield"],
  source: "Test source",
};
const unverified: Credential = {
  id: "award-b",
  kind: "award",
  name: "Example Award",
  issuer: { name: "Other Issuer" },
  verification: { state: "unverified" },
  projectIds: [],
  source: "Test source",
};
const data = {
  credentials: [unverified, verified],
  reference: (id: string) =>
    id === "ref-a"
      ? {
          id,
          label: "Issuer page",
          url: "https://example.com/c",
          credentialId: "X1",
        }
      : undefined,
};

const items = (mode: ObservatoryMode) =>
  buildCertificationsView({ mode, data }).groups.flatMap((g) => g.items);

describe("certifications view: shared data", () => {
  it("shows the same credentials in every mode", () => {
    const ids = MODES.map((m) =>
      items(m)
        .map((i) => i.id)
        .sort(),
    );
    expect(ids[1]).toEqual(ids[0]);
    expect(ids[2]).toEqual(ids[0]);
  });

  it("defaults to the Recruiter lens when no mode is selected", () => {
    expect(buildCertificationsView({ mode: null }).mode).toBe("recruiter");
  });
});

describe("certifications view: depth", () => {
  it("Recruiter is one list, verified first, with no history or anatomy", () => {
    const view = buildCertificationsView({ mode: "recruiter", data });
    expect(view.groups).toHaveLength(1);
    expect(view.groups[0].items.map((i) => i.id)).toEqual([
      "cert-a",
      "award-b",
    ]);
    const [first] = view.groups[0].items;
    expect(first.when).toBeUndefined();
    expect(first.origin).toBeUndefined();
    expect(first.projects).toBeUndefined();
    expect(first.provenance).toBeUndefined();
    expect(first.kind).toBeUndefined();
  });

  it("Explorer groups by kind and adds history, sources and related work", () => {
    const view = buildCertificationsView({ mode: "explorer", data });
    expect(view.groups.map((g) => g.kind)).toEqual(["certification", "award"]);
    const cert = view.groups[0].items[0];
    expect(cert.when).toBe("2025");
    expect(cert.origin).toBe(ORIGIN_LABEL);
    expect(cert.origin).not.toContain("Test source");
    expect(cert.projects).toEqual([{ id: "cybershield", name: "CyberShield" }]);
    expect(cert.provenance).toBeUndefined();
  });

  it("Engineer alone gets provenance, kind and the reference id", () => {
    const [cert, award] = items("engineer")
      .sort((a, b) => a.id.localeCompare(b.id))
      .reverse();
    expect(cert.provenance).toEqual({ kind: "AUTHORED", ref: "Test source" });
    expect(cert.kind).toBe("certification");
    expect(cert.verification.referenceId).toBe("ref-a");
    expect(award.verification.referenceId).toBeUndefined();
    for (const mode of ["recruiter", "explorer"] as const) {
      for (const item of items(mode)) {
        expect(item.provenance).toBeUndefined();
        expect(item.verification.referenceId).toBeUndefined();
      }
    }
  });
});

describe("certifications view: verification honesty", () => {
  it("links a verified credential to its central reference", () => {
    const cert = items("recruiter").find((i) => i.id === "cert-a")!;
    expect(cert.verification).toMatchObject({
      state: "verified",
      link: { href: "https://example.com/c" },
      credentialId: "X1",
    });
  });

  it("states a missing reference plainly", () => {
    const award = items("recruiter").find((i) => i.id === "award-b")!;
    expect(award.verification).toEqual({
      state: "unverified",
      text: UNVERIFIED_NOTE,
    });
  });

  it("never shows 'verified' when the reference cannot be resolved", () => {
    const view = buildCertificationsView({
      mode: "recruiter",
      data: { credentials: [verified], reference: () => undefined },
    });
    expect(view.groups[0].items[0].verification.state).toBe("unverified");
    expect(view.verifiedCount).toBe(0);
  });
});

describe("certifications view: stored data", () => {
  it("reports the certificate-backed SIH credential as verified", () => {
    const view = buildCertificationsView({ mode: "explorer" });
    expect(view.total).toBe(1);
    expect(view.verifiedCount).toBe(1);
    expect(view.groups.map((g) => g.kind)).toEqual(["competition"]);
    expect(view.groups[0].items[0]).toMatchObject({
      id: "sih-2024",
      outcome: "Software Grand Finale Participant",
      when: "2024",
      verification: { state: "verified" },
    });
  });

  it("does not show Hacktoberfest, which Profile owns", () => {
    for (const mode of MODES) {
      const names = buildCertificationsView({ mode }).groups.flatMap((g) =>
        g.items.map((i) => i.name),
      );
      expect(names.join(" ")).not.toMatch(/hacktoberfest/i);
    }
  });
});
