import { describe, expect, it } from "vitest";
import { getProject } from "@/data/registry/store";
import { investigationsFor } from "../investigation/registry";
import { layoutColumns } from "./layout";
import {
  MODULE_MAPS,
  citedModuleIds,
  moduleMapFor,
  moduleMapsFor,
  moduleUrl,
} from "./registry";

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
          `https://github.com/${repository?.owner}/${repository?.repo}/blob/${map.revision}/${[map.folder, item.file].filter(Boolean).join("/")}`,
        );
      }
    },
  );

  it("exists only where a map was read", () => {
    expect(moduleMapFor("cybershield")?.modules.length).toBe(14);
    expect(moduleMapFor("halotask")?.modules.length).toBe(15);
    expect(moduleMapFor("stocksphere")?.modules.length).toBe(15);
    expect(moduleMapFor("aquaveda-v2")?.modules.length).toBe(18);
    expect(moduleMapFor("devlens")?.modules.length).toBe(7);
    expect(moduleMapFor("mystify")?.modules.length).toBe(14);
    expect(moduleMapFor("shopstock")?.modules.length).toBe(11);
    expect(moduleMapFor("sweety")).toBeUndefined();
  });

  it("Mystify: the shell's window core, 14 files and 25 links; the store is used by the shell and not the reverse of its windows", () => {
    const map = moduleMapFor("mystify")!;
    expect(map.links.length).toBe(25);
    const has = (from: string, to: string) =>
      map.links.some((link) => link.from === from && link.to === to);
    expect(has("shell", "window-manager")).toBe(true);
    expect(has("window-manager", "window-geometry")).toBe(true);
    expect(has("store", "notification-model")).toBe(true);
    expect(has("store", "shell")).toBe(false);
  });

  it("ShopStock: the stock-event path; the domain never imports the service or repositories", () => {
    const map = moduleMapFor("shopstock")!;
    expect(map.links.length).toBe(23);
    const layer = (id: string) => map.modules.find((m) => m.id === id)!.file;
    for (const link of map.links) {
      if (layer(link.from).startsWith("domain/")) {
        expect(layer(link.to).startsWith("domain/")).toBe(true);
      }
    }
    expect(
      map.links.some((l) => l.from === "service" && l.to === "event-repo"),
    ).toBe(false); // the repository is handed to the service, not imported
  });

  it("ShopStock's investigation steps land on its map where they cite mapped files", () => {
    const map = moduleMapFor("shopstock")!;
    const inv = investigationsFor("shopstock")[0];
    const onMap = inv.steps
      .filter(
        (step) =>
          citedModuleIds(
            map,
            step.evidence.map((link) => link.href),
          ).size > 0,
      )
      .map((step) => step.id);
    // "replay" cites only recomputeQuantityFromEvents.js, which is outside the slice
    expect(onMap).toEqual(["record", "project", "commit", "undo", "send"]);
  });

  it("DevLens has a workspace overview and a drill-down into @devlens/panel", () => {
    const maps = moduleMapsFor("devlens");
    expect(maps.map((m) => m.tab)).toEqual(["Workspace", "@devlens/panel"]);
    expect(moduleMapFor("devlens")).toBe(maps[0]);
    const panel = maps[1];
    expect(panel.modules.length).toBe(18);
    expect(panel.links.length).toBe(18);
    expect(moduleUrl(panel, panel.modules[0])).toContain(
      "/blob/6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d/packages/panel/src/panel.ts",
    );
    expect([
      ...citedModuleIds(panel, [
        "https://github.com/Mystify7777/DevLens/blob/main/packages/panel/src/filters.ts#L10",
      ]),
    ]).toEqual(["filters"]);
    // panel.ts is the root: nothing in the package imports it
    expect(panel.links.some((l) => l.to === "panel")).toBe(false);
  });

  it("DevLens: packages shown by their entry files; only the playground uses the libraries", () => {
    const map = moduleMapFor("devlens")!;
    expect(map.folder).toBe("");
    expect(map.unit).toBe("package");
    expect(map.links).toHaveLength(11);
    const usedBy = (id: string) =>
      map.links.filter((link) => link.to === id).length;
    expect(usedBy("core")).toBe(6);
    expect(usedBy("playground")).toBe(0);
    for (const id of ["network", "console", "runtime", "react", "panel"]) {
      expect(map.links.filter((link) => link.to === id)).toEqual([
        { from: "playground", to: id },
      ]);
    }
    const url = moduleUrl(
      map,
      map.modules.find((item) => item.id === "core")!,
    );
    expect(url).toMatch(
      /\/blob\/[0-9a-f]{40}\/packages\/core\/src\/index\.ts$/,
    );
  });

  it("AquaVeda v2: a slice across folders, linked by what each file imports", () => {
    const map = moduleMapFor("aquaveda-v2")!;
    expect(map.links).toHaveLength(32);
    const usedBy = (id: string) =>
      map.links.filter((link) => link.to === id).length;
    expect(usedBy("auth.service")).toBe(0);
    expect(usedBy("errors")).toBe(5);
    expect(usedBy("account-state")).toBe(5);
    // Files come from several folders under server/src.
    expect(new Set(map.modules.map((item) => item.file.split("/")[0]))).toEqual(
      new Set(["services", "models", "domain", "config"]),
    );
  });

  it.each(MODULE_MAPS.map((item) => [item.projectId, item] as const))(
    "%s: nodes of neighbouring columns are never level",
    (_id, map) => {
      const { placed, lanes } = layoutColumns(map);
      for (const a of placed) {
        expect(a.y).toBeGreaterThan(0);
        expect(a.y).toBeLessThan(100);
        for (const b of placed.filter((item) => item.column === a.column + 1)) {
          expect(Math.abs(a.y - b.y)).toBeGreaterThanOrEqual(88 / lanes - 1e-9);
        }
      }
    },
  );

  it("StockSphere: the numbers the page states come from the links", () => {
    const map = moduleMapFor("stocksphere")!;
    expect(map.links).toHaveLength(21);
    const usedBy = (id: string) =>
      map.links.filter((link) => link.to === id).length;
    expect(usedBy("ProductRepository")).toBe(4);
    expect(usedBy("ShopRepository")).toBe(4);
    // Files are listed by path under the folder; controllers, entities, DTOs and enums are not modules.
    expect(map.modules.every((item) => item.file.endsWith(".java"))).toBe(true);
    expect(map.modules.map((item) => item.file).join()).not.toMatch(
      /controller|entity|dto/,
    );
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

describe("module map layout", () => {
  const map = moduleMapFor("cybershield")!;
  const { placed, columns } = layoutColumns(map);
  const at = (id: string) => placed.find((item) => item.id === id)!;

  it("has no cycle, and puts every module somewhere", () => {
    expect(placed).toHaveLength(map.modules.length);
    expect(columns).toBe(5);
  });

  it("runs every link left to right, so none points back", () => {
    for (const link of map.links) {
      expect(at(link.to).column, `${link.from}>${link.to}`).toBeGreaterThan(
        at(link.from).column,
      );
    }
  });

  it("puts the entry point at the left and the shared helpers at the right", () => {
    expect(at("trustScanWorker").column).toBe(0);
    expect(at("reportBuilder").column).toBe(1);
    expect(at("networkUtils").column).toBe(4);
    expect(at("urlUtils").column).toBe(4);
  });

  it("never puts two modules on the same spot", () => {
    const spots = placed.map((item) => `${item.x},${item.y}`);
    expect(new Set(spots).size).toBe(spots.length);
  });

  it("refuses links that loop", () => {
    const loop = {
      ...map,
      modules: map.modules.slice(0, 2),
      links: [
        { from: map.modules[0]!.id, to: map.modules[1]!.id },
        { from: map.modules[1]!.id, to: map.modules[0]!.id },
      ],
    };
    expect(() => layoutColumns(loop)).toThrow(/cycle/);
  });

  it("finds the modules a step cites by path, at any revision, and nothing else", () => {
    const map = moduleMapFor("halotask")!;
    const repo = "https://github.com/Mystify7777/HaloTask-Pro";
    const path = "halotasks-client/src/offline/syncQueue.ts";
    expect([
      ...citedModuleIds(map, [`${repo}/blob/abc123/${path}#L10-L20`]),
    ]).toEqual(["syncQueue"]);
    expect(
      citedModuleIds(map, [
        `${repo}/issues/9`,
        `${repo}/blob/abc123/halotasks-client/src/offline/syncQueue.test.ts`,
        `${repo}/blob/abc123/other/syncQueue.ts`,
      ]).size,
    ).toBe(0);
  });
});
