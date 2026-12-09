import { describe, expect, it } from "vitest";
import { getFlagshipProjects, getProjects } from "@/data/registry/store";
import { project } from "@/features/projects/fixtures";
import {
  TIER_LABELS,
  TIER_ORDER,
  describeDeployment,
  getPortfolioTier,
  projectLabel,
} from "@/features/projects/portfolio";
import {
  FLAGSHIP_SEQUENCE,
  getFlagshipCardModels,
} from "@/features/recruiter/flagship-content";

const tierOf = (id: string) =>
  getPortfolioTier(getProjects().find((item) => item.id === id)!);

describe("locked portfolio taxonomy", () => {
  it("uses exactly the four locked tiers, in order", () => {
    expect(TIER_ORDER).toEqual([
      "flagship",
      "featured",
      "evolution",
      "development",
    ]);
    expect(Object.values(TIER_LABELS)).toEqual([
      "Flagship",
      "Featured",
      "Evolution",
      "Active development",
    ]);
  });

  it("classifies every registry project into the locked tier", () => {
    expect(tierOf("mystify")).toBe("flagship");
    expect(tierOf("cybershield")).toBe("flagship");
    expect(tierOf("halotask")).toBe("flagship");
    expect(tierOf("stocksphere")).toBe("featured");
    expect(tierOf("aquaveda-v0")).toBe("evolution");
    expect(tierOf("aquaveda-v1")).toBe("evolution");
    expect(tierOf("aquaveda-v2")).toBe("evolution");
    expect(tierOf("devlens")).toBe("development");
  });

  it("leaves no registry project without a tier", () => {
    for (const record of getProjects()) {
      expect(getPortfolioTier(record), record.id).not.toBeNull();
    }
  });

  it("keeps exactly the three flagships, matching the Recruiter sequence", () => {
    const flagships = getProjects()
      .filter((record) => getPortfolioTier(record) === "flagship")
      .map((record) => record.id)
      .sort();

    expect(flagships).toEqual([...FLAGSHIP_SEQUENCE].sort());
    expect(
      getFlagshipProjects()
        .map((record) => record.id)
        .sort(),
    ).toEqual(flagships);
    expect(
      getFlagshipCardModels(getFlagshipProjects()).map(
        (model) => model.projectId,
      ),
    ).toEqual(["mystify", "cybershield", "halotask"]);
  });

  it("keeps StockSphere Featured and out of the flagship sequence", () => {
    expect(tierOf("stocksphere")).toBe("featured");
    expect(FLAGSHIP_SEQUENCE).not.toContain("stocksphere");
  });

  it("gives a project at most one tier, by fixed precedence", () => {
    const everything = project({
      version: 1,
      maturity: { flagship: true, featured: true, inDevelopment: true },
    });

    expect(getPortfolioTier(everything)).toBe("flagship");
    expect(
      getPortfolioTier({
        ...everything,
        maturity: { featured: true, inDevelopment: true },
      }),
    ).toBe("featured");
    expect(
      getPortfolioTier({ ...everything, maturity: { inDevelopment: true } }),
    ).toBe("evolution");
    expect(
      getPortfolioTier(project({ maturity: { inDevelopment: true } })),
    ).toBe("development");
  });

  it("does not invent a tier for a project that fits none", () => {
    expect(getPortfolioTier(project())).toBeNull();
  });

  it("decides by registry facts, not by name", () => {
    expect(getPortfolioTier(project({ name: "CyberShield" }))).toBeNull();
    expect(getPortfolioTier(project({ id: "x", predecessor: "y" }))).toBe(
      "evolution",
    );
  });
});

describe("labels", () => {
  it("labels versioned projects with their version", () => {
    expect(projectLabel(project({ name: "AquaVeda", version: 1 }))).toBe(
      "AquaVeda v1",
    );
    expect(projectLabel(project({ name: "DevLens" }))).toBe("DevLens");
    expect(projectLabel(project({ name: "AquaVeda", version: 0 }))).toBe(
      "AquaVeda v0",
    );
  });

  it("states presence only as recorded", () => {
    const find = (id: string) => getProjects().find((item) => item.id === id)!;

    expect(describeDeployment(find("devlens"))).toBe("No deployment recorded");
    expect(describeDeployment(find("aquaveda-v1"))).toBe(
      "No deployment recorded",
    );
    expect(describeDeployment(find("mystify"))).toBe("Vercel · Development");
    expect(describeDeployment(find("cybershield"))).toBe("Vercel · Production");
  });
});
