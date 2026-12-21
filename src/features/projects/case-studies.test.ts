import { describe, expect, it } from "vitest";
import { getProject, getTradeoffsByProject } from "@/data/registry/store";
import { RECRUITER_SEQUENCE } from "@/features/recruiter/flagship-content";
import {
  CASE_STUDIES,
  DECISION_EVIDENCE,
  getCaseStudy,
  type CaseStudyPoint,
} from "@/features/projects/case-studies";

const points = (): CaseStudyPoint[] =>
  Object.values(CASE_STUDIES).flatMap((study) => [
    ...(study?.capabilities ?? []),
    ...(study?.decisions ?? []),
  ]);

describe("Recruiter case studies", () => {
  it("only describe projects that exist in the registry", () => {
    for (const id of Object.keys(CASE_STUDIES)) {
      expect(getProject(id), id).toBeDefined();
    }
  });

  it("use the owner-confirmed contribution wording", () => {
    // docs/audits/74-content-audit.md, "Contribution wording".
    expect(getCaseStudy("aquaveda-v2")?.contribution).toBe(
      "Product and technical lead for the v2 rebuild, working with primary contributors Aditya, Shubham and Manshi.",
    );
    expect(getCaseStudy("halotask")?.contribution).toBe(
      "Sole developer: took it from a vanilla todo list to a MERN productivity app. I built HaloTask Pro with assistance from Claude and ChatGPT, which I used as development tools throughout the project.",
    );
    expect(getCaseStudy("stocksphere")?.contribution).toBe(
      "Built the full-stack inventory platform: Spring Boot, MySQL and React.",
    );
    expect(getCaseStudy("aquaveda-v0")?.contribution).toBe(
      "SIH team project; I contributed as a team member.",
    );
    expect(getCaseStudy("cybershield")?.contribution).toContain(
      "Aditya contributed selected frontend work.",
    );
    // No case study yet: the page says so, nothing is invented.
    expect(getCaseStudy("devlens")).toBeUndefined();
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

  it("links StockSphere to the pinned engineering book and its capability chapters", () => {
    const study = getCaseStudy("stocksphere")!;
    const book = getProject("stocksphere")!.links!.find(
      (link) => link.label === "StockSphere engineering book",
    )!;
    const base = book.url.replace(/README\.md$/, "");
    expect(study.proof?.url).toBe(base + "02-ownership-is-a-query-shape.md");
    expect(study.capabilities?.[1].evidence.map((link) => link.url)).toContain(
      base + "06-a-transfer-is-two-rows-and-one-transaction.md",
    );
    expect(base).toContain("/blob/29f4ac76a157bc233aeda3ffca60ddd285bca714/");
  });

  it("link registry decisions to real records, each with a source", () => {
    const records = new Set(
      ["aquaveda-v2", "cybershield"].flatMap((id) =>
        getTradeoffsByProject(id).map((tradeoff) => tradeoff.id),
      ),
    );
    for (const [id, links] of Object.entries(DECISION_EVIDENCE)) {
      expect(records.has(id), id).toBe(true);
      expect(links?.length, id).toBeGreaterThan(0);
      for (const link of links ?? []) expect(link.url).toMatch(/^https:\/\//);
    }
    // Every registry decision of the projects that have a case study is linked.
    for (const id of records) expect(DECISION_EVIDENCE[id], id).toBeDefined();
  });

  it("do not state who authored a repository's commits", () => {
    for (const study of Object.values(CASE_STUDIES)) {
      expect((study?.evidenceNotes ?? []).join(" ")).not.toMatch(/commits/i);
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
