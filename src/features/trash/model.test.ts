import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import {
  TRASH_NAMES,
  buildVaultView,
  isRetired,
  type VaultSources,
} from "@/features/trash/model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

const make = (
  id: string,
  extra: Partial<ProjectRecord> = {},
): ProjectRecord => ({
  id,
  name: id.toUpperCase(),
  summary: `${id} summary`,
  type: "APPLICATION",
  status: "ARCHIVED",
  ...extra,
});
const sourcesOf = (records: ProjectRecord[]): VaultSources => ({
  getProjects: () => records,
});

describe("what counts as retired", () => {
  it("is exactly the Archived status, whatever else a project is", () => {
    expect(isRetired(make("a"))).toBe(true);
    for (const status of [
      "ACTIVE",
      "COMPLETED",
      "DORMANT",
      "PLANNED",
    ] as const) {
      expect(isRetired(make("a", { status }))).toBe(false);
    }
  });

  it("holds every Archived project in the registry, and only those", () => {
    const expected = getProjects()
      .filter((project) => project.status === "ARCHIVED")
      .map((project) => project.id);
    for (const mode of MODES) {
      expect(buildVaultView(mode).entries.map((entry) => entry.id)).toEqual(
        expected,
      );
    }
    expect(expected).toContain("aquaveda-v0");
  });
});

describe("naming", () => {
  it("uses each mode's own name", () => {
    expect(TRASH_NAMES).toEqual({
      recruiter: "Recycle Bin",
      explorer: "Archive Vault",
      engineer: "Null Container",
    });
    for (const mode of MODES) {
      expect(buildVaultView(mode).name).toBe(TRASH_NAMES[mode]);
    }
  });

  it("falls back to the most bounded mode when none is chosen", () => {
    expect(buildVaultView(null).name).toBe("Recycle Bin");
  });
});

describe("only what the registry records", () => {
  it("says a reason and a date are missing rather than inventing them", () => {
    const [entry] = buildVaultView("recruiter", sourcesOf([make("a")])).entries;
    expect(entry.reason).toBeNull();
    expect(entry.retiredOn).toBeNull();
  });

  it("passes a recorded reason and date through", () => {
    const [entry] = buildVaultView(
      "recruiter",
      sourcesOf([
        make("a", {
          archiveReason: "Replaced by a rebuild.",
          archivedAt: "2026-03-04T00:00:00Z",
        }),
      ]),
    ).entries;
    expect(entry.reason).toBe("Replaced by a rebuild.");
    expect(entry.retiredOn).toBe("2026-03-04");
  });

  it("treats a blank reason as no reason", () => {
    const [entry] = buildVaultView(
      "recruiter",
      sourcesOf([make("a", { archiveReason: "   " })]),
    ).entries;
    expect(entry.reason).toBeNull();
  });

  it("does not infer retirement from a name, a version or a successor", () => {
    const view = buildVaultView(
      "explorer",
      sourcesOf([
        make("old-version", { status: "DORMANT", successor: "new" }),
        make("new", { status: "ACTIVE", predecessor: "old-version" }),
      ]),
    );
    expect(view.entries).toEqual([]);
  });
});

describe("depth by mode", () => {
  const records = [
    make("old", { successor: "new" }),
    make("new", { status: "ACTIVE", name: "Newer" }),
  ];
  const entry = (mode: ObservatoryMode) =>
    buildVaultView(mode, sourcesOf(records)).entries[0];

  it("Recruiter sees the work and its reason, nothing technical", () => {
    expect(entry("recruiter").succeededBy).toBeNull();
    expect(entry("recruiter").anatomy).toBeNull();
  });

  it("Explorer adds what followed it, as the registry links it", () => {
    expect(entry("explorer").succeededBy).toEqual({
      id: "new",
      label: "Newer",
    });
    expect(entry("explorer").anatomy).toBeNull();
  });

  it("Engineer adds the registry's identifiers too", () => {
    expect(entry("engineer").succeededBy?.id).toBe("new");
    expect(entry("engineer").anatomy).toEqual({
      identifier: "old",
      status: "ARCHIVED",
      type: "APPLICATION",
    });
  });

  it("ignores a successor link that points at nothing", () => {
    const view = buildVaultView(
      "explorer",
      sourcesOf([make("old", { successor: "ghost" })]),
    );
    expect(view.entries[0].succeededBy).toBeNull();
  });

  it("lists the same entries in every mode; only depth differs", () => {
    const ids = (mode: ObservatoryMode) =>
      buildVaultView(mode, sourcesOf(records)).entries.map((e) => e.id);
    expect(ids("explorer")).toEqual(ids("recruiter"));
    expect(ids("engineer")).toEqual(ids("recruiter"));
  });
});

describe("empty", () => {
  it("has no entries when nothing is retired", () => {
    for (const mode of MODES) {
      expect(
        buildVaultView(mode, sourcesOf([make("a", { status: "ACTIVE" })]))
          .entries,
      ).toEqual([]);
    }
  });
});
