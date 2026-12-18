import { describe, expect, it } from "vitest";
import { getFlagshipProjects, getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import { getCaseStudy } from "@/features/projects/case-studies";
import {
  FLAGSHIP_SEQUENCE,
  formatCompactStack,
  formatTechLine,
  getRecruiterCardModels,
  RECRUITER_SEQUENCE,
  toFlagshipCardModel,
} from "@/features/recruiter/flagship-content";

const project = (overrides: Partial<ProjectRecord>): ProjectRecord =>
  ({
    id: "p",
    name: "P",
    summary: "Summary",
    type: "APPLICATION",
    status: "ACTIVE",
    ...overrides,
  }) as ProjectRecord;

describe("recruiter project selection", () => {
  const ids = (projects = getProjects()) =>
    getRecruiterCardModels(projects).map((model) => model.projectId);

  it("presents the four featured projects in order from the real registry", () => {
    expect(ids()).toEqual([
      "aquaveda-v2",
      "halotask",
      "cybershield",
      "stocksphere",
    ]);
    expect(ids()).toEqual([...RECRUITER_SEQUENCE]);
  });

  it("names the AquaVeda version rather than flattening it", () => {
    expect(getRecruiterCardModels(getProjects())[0].name).toBe("AquaVeda v2");
  });

  it("leaves the flagship tier at three, separate from Featured", () => {
    expect(
      getFlagshipProjects()
        .map((p) => p.id)
        .sort(),
    ).toEqual([...FLAGSHIP_SEQUENCE].sort());
    for (const flagship of getFlagshipProjects()) {
      expect(flagship.maturity?.featured, flagship.id).not.toBe(true);
    }
  });

  it("ignores projects outside the sequence", () => {
    expect(
      ids([project({ id: "mystify" }), project({ id: "halotask" })]),
    ).toEqual(["halotask"]);
  });
});

describe("flagship card model", () => {
  it("uses registry signal, then capability, then summary", () => {
    expect(
      toFlagshipCardModel(
        project({ signal: "S", capability: "C", summary: "M" }),
      ).description,
    ).toBe("S");
    expect(
      toFlagshipCardModel(project({ capability: "C", summary: "M" }))
        .description,
    ).toBe("C");
    expect(toFlagshipCardModel(project({ summary: "M" })).description).toBe(
      "M",
    );
  });

  it("puts engineering identity first and keeps thesis as a separate footer field", () => {
    const model = toFlagshipCardModel(
      project({ engineeringIdentity: "Evidence Aggregation", thesis: "T" }),
    );

    expect(model.engineeringIdentity).toBe("Evidence Aggregation");
    expect(model.thesis).toBe("T");
  });

  it("formats the technology line as one sentence-style line", () => {
    expect(formatTechLine(undefined)).toBeNull();
    expect(formatTechLine([])).toBeNull();
    expect(formatTechLine(["React"])).toBe("Built with React");
    expect(formatTechLine(["React", "Node.js"])).toBe(
      "Built with React and Node.js",
    );
    expect(formatTechLine(["React", "Node.js", "MongoDB"])).toBe(
      "Built with React, Node.js and MongoDB",
    );
  });
});

describe("featured card content", () => {
  const cards = () => getRecruiterCardModels(getProjects());

  it("describes each project and its role with the case-study fields the index uses", () => {
    for (const card of cards()) {
      const study = getCaseStudy(card.projectId);
      expect(card.product, card.projectId).toBe(
        study?.summary ??
          getProjects().find((p) => p.id === card.projectId)!.summary,
      );
      expect(card.role, card.projectId).toBe(study?.role ?? null);
      expect(card.product.length, card.projectId).toBeGreaterThan(10);
    }
  });

  it("shows a role for every featured project that has one recorded, and never invents one", () => {
    const byId = Object.fromEntries(cards().map((c) => [c.projectId, c.role]));
    expect(byId.halotask).toBe("Sole developer");
    expect(byId.cybershield).toBe("Project lead and primary developer");
    expect(byId["aquaveda-v2"]).toBe("Product and technical lead, v2 rebuild");
    expect(toFlagshipCardModel(project({ id: "unwritten" })).role).toBeNull();
  });

  it("falls back to the registry summary when no case study exists", () => {
    expect(
      toFlagshipCardModel(project({ summary: "From the registry." })).product,
    ).toBe("From the registry.");
  });

  it("shows a few technologies, and how many it left out", () => {
    expect(formatCompactStack(undefined)).toBeNull();
    expect(formatCompactStack([])).toBeNull();
    expect(formatCompactStack(["React", "Vite"])).toBe("React · Vite");
    expect(formatCompactStack(["A", "B", "C", "D", "E", "F"])).toBe(
      "A · B · C · D +2",
    );
    expect(formatCompactStack(["A", "B", "C", "D"])).toBe("A · B · C · D");
  });
});
