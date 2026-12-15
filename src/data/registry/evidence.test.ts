import { describe, expect, it } from "vitest";
import { registryData } from "@/data/registry/data";
import {
  getConstraintsByProject,
  getTradeoffsByProject,
} from "@/data/registry/store";

const byId = (id: string) => registryData.projects.find((p) => p.id === id)!;

describe("registry evidence", () => {
  it("marks only owner-checked deployments as verified live", () => {
    const live = registryData.projects
      .filter((p) => p.deploymentStatus === "VERIFIED_LIVE")
      .map((p) => p.id);

    expect(live).toEqual([
      "cybershield",
      "halotask",
      "stocksphere",
      "aquaveda-v0",
      "aquaveda-v2",
      "shopstock",
    ]);
  });

  it("gives every project an explicit deployment status", () => {
    for (const project of registryData.projects) {
      expect(project.deploymentStatus, project.id).toBeDefined();
    }
  });

  it("never pairs a URL with a status that denies deployment", () => {
    for (const project of registryData.projects) {
      if (!project.deployment?.url) continue;
      expect(["VERIFIED_LIVE", "URL_RECORDED"], project.id).toContain(
        project.deploymentStatus,
      );
    }
  });

  it("records ShopStock as verified live", () => {
    const shopstock = byId("shopstock");

    expect(shopstock.deployment?.url).toBe("https://shopstock-beta.vercel.app");
    expect(shopstock.deploymentStatus).toBe("VERIFIED_LIVE");
  });

  it("does not claim Good Finds is in development while it is planned", () => {
    const goodFinds = byId("good-finds");

    expect(goodFinds.status).toBe("PLANNED");
    expect(goodFinds.maturity?.inDevelopment).not.toBe(true);
  });

  it("keeps decision records attached to a real project", () => {
    const ids = new Set(registryData.projects.map((p) => p.id));
    for (const record of [
      ...registryData.constraints,
      ...registryData.tradeoffs,
    ]) {
      expect(ids.has(record.project ?? ""), record.id).toBe(true);
      expect(record.id.startsWith(`${record.project}:`), record.id).toBe(true);
    }
  });

  it("says the distributed TrustScan queue is planned, not built", () => {
    const worker = registryData.tradeoffs.find(
      (t) => t.id === "cybershield:tradeoff-process-local-worker",
    )!;

    expect(worker.rationale).toMatch(/planned and NOT implemented/);
  });

  it("holds only the owner-approved decision records", () => {
    const counts = (records: readonly { project?: string }[]) =>
      records.reduce<Record<string, number>>((all, record) => {
        const id = record.project ?? "";
        return { ...all, [id]: (all[id] ?? 0) + 1 };
      }, {});

    expect(counts(registryData.constraints)).toEqual({ cybershield: 1 });
    expect(counts(registryData.tradeoffs)).toEqual({
      cybershield: 3,
      devlens: 4,
      "aquaveda-v2": 5,
    });
    expect(getConstraintsByProject("cybershield")).toHaveLength(1);
    expect(getTradeoffsByProject("aquaveda-v2")).toHaveLength(5);
  });

  it("points AquaVeda v1 at its own repository", () => {
    expect(byId("aquaveda-v1").repository?.repo).toBe("AquaVeda2");
    expect(byId("aquaveda-v0").repository?.repo).toBe("AquaVeda");
    expect(byId("aquaveda-v1").deploymentStatus).toBe("NOT_DEPLOYED");
    expect(byId("aquaveda-v1").status).toBe("DORMANT");
  });

  it("states a gained/sacrificed pair only with both halves", () => {
    for (const tradeoff of registryData.tradeoffs) {
      if (!tradeoff.exchange) continue;
      expect(tradeoff.exchange.gained, tradeoff.id).not.toBe(
        tradeoff.exchange.sacrificed,
      );
    }
  });

  it("still holds no observations", () => {
    expect(registryData.observations).toHaveLength(0);
  });
});
