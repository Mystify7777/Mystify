import { describe, expect, it } from "vitest";
import { getProject } from "@/data/registry/store";
import { RECRUITER_SEQUENCE } from "@/features/recruiter/flagship-content";
import {
  CASE_STUDIES,
  type CaseStudyPoint,
} from "@/features/projects/case-studies";

const points = (): CaseStudyPoint[] =>
  Object.values(CASE_STUDIES).flatMap((study) => [
    ...(study.capabilities ?? []),
    ...(study.decisions ?? []),
  ]);

describe("Recruiter case studies", () => {
  it("only describe projects that exist in the registry", () => {
    for (const id of Object.keys(CASE_STUDIES)) {
      expect(getProject(id), id).toBeDefined();
    }
  });

  it("use the owner-confirmed contribution wording, and none where it is not recorded", () => {
    // docs/audits/74-content-audit.md, "Contribution wording".
    expect(CASE_STUDIES["aquaveda-v2"].contribution).toBe(
      "I rebuilt the platform using Next.js.",
    );
    expect(CASE_STUDIES["aquaveda-v0"].contribution).toBe(
      "SIH team project; I contributed as a team member.",
    );
    expect(CASE_STUDIES.cybershield.contribution).toContain(
      "Aditya contributed selected frontend work.",
    );
    // No wording supplied: the page must say so, not guess.
    expect(CASE_STUDIES.halotask?.contribution).toBeUndefined();
    expect(CASE_STUDIES.stocksphere).toBeUndefined();
  });

  it("back every capability and decision with a source", () => {
    expect(points().length).toBeGreaterThan(0);
    for (const point of points()) {
      expect(point.evidence.length, point.title).toBeGreaterThan(0);
      for (const link of point.evidence) {
        expect(link.url, point.title).toMatch(/^https:\/\//);
      }
    }
  });

  it("keep the agreed featured order, with AquaVeda v2 as the AquaVeda entry", () => {
    expect(RECRUITER_SEQUENCE).toEqual([
      "aquaveda-v2",
      "halotask",
      "cybershield",
      "stocksphere",
    ]);
  });
});
