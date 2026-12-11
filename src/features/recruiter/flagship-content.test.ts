import { describe, expect, it } from "vitest";
import { getFlagshipProjects, getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import {
  FLAGSHIP_SEQUENCE,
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
