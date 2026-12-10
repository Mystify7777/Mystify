import { describe, expect, it } from "vitest";
import { getFlagshipProjects, getProject } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import {
  FLAGSHIP_SEQUENCE,
  formatTechLine,
  getFlagshipCardModels,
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

describe("flagship selection", () => {
  it("renders exactly the three locked flagships in locked order from the real registry", () => {
    const ids = getFlagshipCardModels(getFlagshipProjects()).map(
      (model) => model.projectId,
    );

    expect(ids).toEqual(["cybershield", "halotask", "stocksphere"]);
  });

  it("never promotes Mystify, AquaVeda or DevLens", () => {
    const ids = getFlagshipCardModels(getFlagshipProjects()).map(
      (model) => model.projectId,
    );

    for (const excluded of [
      "mystify",
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
      "devlens",
    ]) {
      expect(ids).not.toContain(excluded);
      expect(getProject(excluded)?.maturity?.flagship).not.toBe(true);
    }
  });

  it("ignores a flagship flag on a project outside the locked sequence", () => {
    const stray = project({ id: "mystify", name: "Mystify Observatory" });
    const models = getFlagshipCardModels([
      project({ id: "stocksphere", name: "StockSphere" }),
      stray,
      project({ id: "halotask", name: "HaloTask Pro" }),
    ]);

    expect(models.map((model) => model.projectId)).toEqual([
      "halotask",
      "stocksphere",
    ]);
  });

  it("keeps the sequence definition aligned with the locked order", () => {
    expect(FLAGSHIP_SEQUENCE).toEqual([
      "cybershield",
      "halotask",
      "stocksphere",
    ]);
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
