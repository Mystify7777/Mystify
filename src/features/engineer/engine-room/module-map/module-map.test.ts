import { describe, expect, it } from "vitest";
import { getProject } from "@/data/registry/store";
import { MODULE_MAPS, moduleMapFor, moduleUrl } from "./registry";

describe("module maps", () => {
  it.each(MODULE_MAPS.map((map) => [map.projectId, map] as const))(
    "%s: every link joins two listed modules, once, and none joins a module to itself",
    (_id, map) => {
      const ids = map.modules.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(new Set(map.modules.map((item) => item.file)).size).toBe(
        ids.length,
      );
      const seen = new Set<string>();
      for (const link of map.links) {
        expect(ids, link.from).toContain(link.from);
        expect(ids, link.to).toContain(link.to);
        expect(link.from).not.toBe(link.to);
        const key = `${link.from}>${link.to}`;
        expect(seen.has(key), key).toBe(false);
        seen.add(key);
        if (link.via) expect(link.via.length).toBeGreaterThan(0);
      }
    },
  );

  it.each(MODULE_MAPS.map((map) => [map.projectId, map] as const))(
    "%s: describes every module, and pins a full revision of the registry's repository",
    (_id, map) => {
      expect(map.revision).toMatch(/^[0-9a-f]{40}$/);
      const repository = getProject(map.projectId)?.repository;
      for (const item of map.modules) {
        expect(item.description.trim().length, item.id).toBeGreaterThan(10);
        expect(moduleUrl(map, item)).toBe(
          `https://github.com/${repository?.owner}/${repository?.repo}/blob/${map.revision}/${map.folder}/${item.file}`,
        );
      }
    },
  );

  it("exists only where a map was read", () => {
    expect(moduleMapFor("cybershield")?.modules.length).toBe(14);
    expect(moduleMapFor("stocksphere")).toBeUndefined();
  });

  it("CyberShield: the numbers the page states come from the links", () => {
    const map = moduleMapFor("cybershield")!;
    const usedBy = (id: string) =>
      map.links.filter((link) => link.to === id).length;
    expect(map.links).toHaveLength(23);
    expect(usedBy("networkUtils")).toBe(6);
    // The barrel is not a module: nothing links to or from index.js.
    expect(map.modules.map((item) => item.file)).not.toContain("index.js");
    // The signals are reached through a re-export, not imported directly.
    const viaFacade = map.links.filter((link) => link.via);
    expect(viaFacade.map((link) => link.to).sort()).toEqual([
      "domainSignal",
      "headerSignal",
      "reputationSignal",
      "sslSignal",
    ]);
    expect(new Set(viaFacade.map((link) => link.from))).toEqual(
      new Set(["reportBuilder"]),
    );
  });
});
