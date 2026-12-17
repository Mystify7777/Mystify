import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import type { ObservatoryMode } from "@/state/use-observatory-store";
import type { ProjectRecord } from "@/data/registry/types";
import { makeSources, project } from "@/features/projects/fixtures";
import {
  buildProjectIndex,
  type IndexEntry,
} from "@/features/projects/index-model";

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];
const all = getProjects();
const entriesOf = (mode: ObservatoryMode) =>
  buildProjectIndex(all, mode).sections.flatMap((section) =>
    section.groups.flatMap((group) => group.entries),
  );
/** Listed entries plus Recruiter's cards. */
const idsOf = (mode: ObservatoryMode) => [
  ...buildProjectIndex(all, mode).featured.map((item) => item.id),
  ...entriesOf(mode).map((item) => item.id),
];
const entry = (id: string, mode: ObservatoryMode = "explorer"): IndexEntry =>
  entriesOf(mode).find((item) => item.id === id)!;

describe("discoverability", () => {
  it.each(MODES)("lists every registry project exactly once in %s", (mode) => {
    const ids = idsOf(mode);

    expect([...ids].sort()).toEqual(all.map((item) => item.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    expect(buildProjectIndex(all, mode).total).toBe(all.length);
  });

  it("shows the same projects in every mode (one shared implementation)", () => {
    const sets = MODES.map((mode) => idsOf(mode).sort());

    expect(sets[1]).toEqual(sets[0]);
    expect(sets[2]).toEqual(sets[0]);
  });
});

describe("Recruiter featured cards", () => {
  const model = buildProjectIndex(all, "recruiter");
  const card = (id: string) => model.featured.find((item) => item.id === id)!;

  it("leads with the four in the agreed order, each readable on its own", () => {
    expect(model.featured.map((item) => item.id)).toEqual([
      "aquaveda-v2",
      "halotask",
      "cybershield",
      "stocksphere",
    ]);
    for (const item of model.featured) {
      expect(item.role, item.id).toBeTruthy();
      expect(item.summary, item.id).toBeTruthy();
      expect(item.liveUrl, item.id).toMatch(/^https:/);
      expect(item.repository, item.id).not.toBeNull();
    }
  });

  it("does not claim what the sources do not show", () => {
    expect(card("stocksphere").summary).not.toMatch(/public|storefront/i);
    expect(card("cybershield").summary).not.toMatch(/\bAI\b/);
  });

  it("offers no live or repository link that the record cannot back", () => {
    const [only] = buildProjectIndex(
      [project({ id: "halotask", deploymentStatus: "URL_RECORDED" })],
      "recruiter",
      makeSources({ projects: [] }),
    ).featured;

    expect(only.liveUrl).toBeNull();
    expect(only.repository).toBeNull();
  });

  it("labels the AquaVeda versions left in the list as earlier ones", () => {
    const evolution = model.sections.find((s) => s.tier === "evolution")!;

    expect(evolution.groups[0].label).toBe("AquaVeda earlier versions");
    expect(evolution.groups[0].entries.map((item) => item.id)).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
    ]);
  });

  it.each(["explorer", "engineer"] as const)("has none in %s", (mode) => {
    expect(buildProjectIndex(all, mode).featured).toEqual([]);
  });
});

describe("taxonomy grouping", () => {
  const sections = buildProjectIndex(all, "explorer").sections;

  it("orders sections Flagship, Featured, Evolution, Active development", () => {
    expect(sections.map((section) => section.label)).toEqual([
      "Flagship",
      "Evolution",
      "Active development",
      null,
    ]);
  });

  it("places each project in its locked tier", () => {
    const idsIn = (tier: string) =>
      sections
        .find((section) => section.tier === tier)!
        .groups.flatMap((group) => group.entries.map((item) => item.id));

    expect(idsIn("flagship")).toEqual([
      "cybershield",
      "halotask",
      "stocksphere",
    ]);
    expect(idsIn("evolution")).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
    ]);
    expect(idsIn("development")).toEqual([
      "devlens",
      "shopstock",
      "sweety",
      "word-wizards",
    ]);
  });

  it("follows the locked flagship sequence regardless of registry order", () => {
    const flagship = sections[0].groups.flatMap((group) =>
      group.entries.map((item) => item.id),
    );
    const reversed = buildProjectIndex([...all].reverse(), "explorer").sections;
    const reversedFlagship = reversed[0].groups.flatMap((group) =>
      group.entries.map((item) => item.id),
    );

    expect(flagship).toEqual(["cybershield", "halotask", "stocksphere"]);
    expect(reversedFlagship).toEqual(flagship);
  });

  it("reports each section's size", () => {
    expect(sections.map((section) => section.count)).toEqual([3, 3, 4, 2]);
  });

  it("omits tiers that have no projects", () => {
    const only = buildProjectIndex(
      [project({ id: "solo", maturity: { featured: true } })],
      "explorer",
      makeSources({ projects: [] }),
    );

    expect(only.sections.map((section) => section.tier)).toEqual(["featured"]);
  });

  it("shows a project that fits no tier ungrouped, without inventing a label", () => {
    const model = buildProjectIndex(
      [
        project({ id: "loose" }),
        project({ id: "feat", maturity: { featured: true } }),
      ],
      "explorer",
      makeSources({ projects: [] }),
    );
    const last = model.sections[model.sections.length - 1];

    expect(last.tier).toBeNull();
    expect(last.label).toBeNull();
    expect(last.groups[0].entries[0].id).toBe("loose");
  });
});

describe("AquaVeda evolution", () => {
  const evolution = buildProjectIndex(all, "explorer").sections.find(
    (section) => section.tier === "evolution",
  )!;

  it("is one connected group of three, not three unrelated entries", () => {
    expect(evolution.groups).toHaveLength(1);
    expect(evolution.groups[0].connected).toBe(true);
    expect(evolution.groups[0].label).toBe("AquaVeda evolution");
    expect(evolution.groups[0].entries).toHaveLength(3);
  });

  it("keeps v0 → v1 → v2 as separate, individually addressable versions", () => {
    const entries = evolution.groups[0].entries;

    expect(entries.map((item) => item.id)).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
    ]);
    expect(entries.map((item) => item.label)).toEqual([
      "AquaVeda v0",
      "AquaVeda v1",
      "AquaVeda v2",
    ]);
    expect(entries.map((item) => item.statusLabel)).toEqual([
      "Archived",
      "Dormant",
      "Active",
    ]);
  });

  it("does not connect projects that are not versions of each other", () => {
    const sections = buildProjectIndex(all, "explorer").sections;

    for (const section of sections.filter((s) => s.tier !== "evolution")) {
      expect(section.groups.every((group) => !group.connected)).toBe(true);
    }
  });

  it("lists a lone versioned project as a single entry", () => {
    const lone = project({ id: "lone", name: "Lone", version: 0 });
    const model = buildProjectIndex(
      [lone],
      "explorer",
      makeSources({ projects: [lone] }),
    );

    expect(model.sections[0].groups[0].connected).toBe(false);
    expect(model.sections[0].groups[0].entries).toHaveLength(1);
  });

  it("never lists a chain member twice when data points at it from both sides", () => {
    const a = project({ id: "a", version: 0, successor: "b" });
    const b = project({ id: "b", version: 1, predecessor: "a" });
    const model = buildProjectIndex(
      [b, a],
      "explorer",
      makeSources({ projects: [a, b] }),
    );
    const ids = model.sections[0].groups.flatMap((g) =>
      g.entries.map((e) => e.id),
    );

    expect(ids).toEqual(["a", "b"]);
  });

  it("keeps a chain member from another tier in its own tier", () => {
    const a = project({ id: "a", name: "Ev", version: 0, successor: "b" });
    const b = project({
      id: "b",
      name: "Ev",
      version: 1,
      predecessor: "a",
      maturity: { featured: true },
    });
    const model = buildProjectIndex(
      [a, b],
      "explorer",
      makeSources({ projects: [a, b] }),
    );
    const placed = model.sections.flatMap((s) =>
      s.groups.flatMap((g) => g.entries.map((e) => e.id)),
    );

    expect(placed.sort()).toEqual(["a", "b"]);
    expect(
      model.sections.find((s) => s.tier === "featured")!.groups[0].entries[0]
        .id,
    ).toBe("b");
  });
});

describe("chains that cross tiers", () => {
  const link = (
    id: string,
    version: number,
    relations: Partial<ProjectRecord> = {},
  ) => project({ id, name: "Ev", version, ...relations });

  const evolutionGroups = (projects: ProjectRecord[]) =>
    buildProjectIndex(
      projects,
      "explorer",
      makeSources({ projects }),
    ).sections.find((section) => section.tier === "evolution")!.groups;

  // A → B → C, where B is Featured and A and C are Evolution.
  const a = link("a", 0, { successor: "b" });
  const b = link("b", 1, {
    predecessor: "a",
    successor: "c",
    maturity: { featured: true },
  });
  const c = link("c", 2, { predecessor: "b" });

  it("never connects A and C across a Featured B", () => {
    const groups = evolutionGroups([a, b, c]);

    expect(groups.map((group) => group.id)).toEqual(["project:a", "project:c"]);
    expect(groups.every((group) => !group.connected)).toBe(true);
    expect(groups.every((group) => group.entries.length === 1)).toBe(true);
    expect(groups.every((group) => group.label === null)).toBe(true);
  });

  it("gives the same result whatever order the registry lists them in", () => {
    for (const order of [
      [a, b, c],
      [c, b, a],
      [b, a, c],
      [c, a, b],
    ]) {
      const groups = evolutionGroups(order);

      expect(groups.map((group) => group.entries[0].id).sort()).toEqual([
        "a",
        "c",
      ]);
      expect(groups.every((group) => !group.connected)).toBe(true);
    }
  });

  it("keeps B in its own tier and lists every version exactly once", () => {
    const model = buildProjectIndex(
      [a, b, c],
      "explorer",
      makeSources({ projects: [a, b, c] }),
    );
    const placed = model.sections.flatMap((section) =>
      section.groups.flatMap((group) => group.entries.map((entry) => entry.id)),
    );

    expect(
      model.sections.find((s) => s.tier === "featured")!.groups[0].entries[0]
        .id,
    ).toBe("b");
    expect([...placed].sort()).toEqual(["a", "b", "c"]);
  });

  it("still connects a contiguous run that survives on one side of the split", () => {
    // A → B → C → D with B Featured: A stands alone, C → D stay connected.
    const four = [
      link("a", 0, { successor: "b" }),
      link("b", 1, {
        predecessor: "a",
        successor: "c",
        maturity: { featured: true },
      }),
      link("c", 2, { predecessor: "b", successor: "d" }),
      link("d", 3, { predecessor: "c" }),
    ];
    const groups = evolutionGroups(four);

    expect(groups.map((group) => group.id)).toEqual(["project:a", "chain:c"]);
    expect(groups[0].connected).toBe(false);
    expect(groups[1].connected).toBe(true);
    expect(groups[1].entries.map((entry) => entry.id)).toEqual(["c", "d"]);
  });

  it("connects the leading run when the foreign member is last", () => {
    const three = [
      link("a", 0, { successor: "b" }),
      link("b", 1, { predecessor: "a", successor: "c" }),
      link("c", 2, { predecessor: "b", maturity: { featured: true } }),
    ];
    const groups = evolutionGroups(three);

    expect(groups).toHaveLength(1);
    expect(groups[0].connected).toBe(true);
    expect(groups[0].entries.map((entry) => entry.id)).toEqual(["a", "b"]);
  });

  it("leaves the real AquaVeda chain connected as one group of three", () => {
    const groups = buildProjectIndex(all, "explorer").sections.find(
      (section) => section.tier === "evolution",
    )!.groups;

    expect(groups).toHaveLength(1);
    expect(groups[0].entries.map((entry) => entry.id)).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
    ]);
  });
});

describe("scan signals", () => {
  it("exposes the entry question and engineering identity from the registry", () => {
    for (const record of all) {
      const item = entry(record.id);

      expect(item.entryQuestion).toBe(record.entryQuestion ?? null);
      expect(item.engineeringIdentity).toBe(record.engineeringIdentity ?? null);
    }
  });

  it("carries no content that is not a registry field", () => {
    const keys = Object.keys(entry("cybershield")).sort();

    expect(keys).toEqual(
      [
        "deployment",
        "engineeringIdentity",
        "entryQuestion",
        "id",
        "identifier",
        "label",
        "statusLabel",
        "summary",
        "typeCode",
        "versionLabel",
      ].sort(),
    );
  });

  it("presents DevLens as in development, with no deployment claimed", () => {
    const devlens = entry("devlens");
    const section = buildProjectIndex(all, "explorer").sections.find((s) =>
      s.groups.some((g) => g.entries.some((e) => e.id === "devlens")),
    )!;

    expect(section.label).toBe("Active development");
    expect(devlens.deployment).toBe("No deployment recorded");
    expect(devlens.deployment).not.toMatch(/vercel|live|production/i);
  });

  it("does not present undeployed AquaVeda v1 as deployed either", () => {
    expect(entry("aquaveda-v1").deployment).toBe("No deployment recorded");
  });

  it("falls back to the summary only when there is no entry question", () => {
    const bare = project({ id: "bare", summary: "Just a summary." });
    const model = buildProjectIndex(
      [bare],
      "explorer",
      makeSources({ projects: [bare] }),
    );
    const item = model.sections[0].groups[0].entries[0];

    expect(item.entryQuestion).toBeNull();
    expect(item.summary).toBe("Just a summary.");
  });
});

describe("mode visibility", () => {
  it("shows registry anatomy only to the Engineer", () => {
    expect(entry("cybershield", "engineer")).toMatchObject({
      identifier: "cybershield",
      typeCode: "APPLICATION",
    });
    for (const mode of ["recruiter", "explorer"] as const) {
      // Recruiter's CyberShield is a card, so check every listed entry.
      for (const item of entriesOf(mode)) {
        expect(item).toMatchObject({ identifier: null, typeCode: null });
      }
      expect(JSON.stringify(buildProjectIndex(all, mode))).not.toContain(
        "APPLICATION",
      );
    }
  });

  it("is otherwise identical across modes", () => {
    const strip = (mode: ObservatoryMode) =>
      entriesOf(mode).map(({ identifier, typeCode, ...rest }) => {
        void identifier;
        void typeCode;
        return rest;
      });

    // Recruiter lists everything that is not already in a card, unchanged.
    const carded = buildProjectIndex(all, "recruiter").featured.map(
      (item) => item.id,
    );
    const byId = (items: { id: string }[]) =>
      [...items].sort((a, b) => a.id.localeCompare(b.id));
    expect(byId(strip("recruiter"))).toEqual(
      byId(strip("explorer").filter((item) => !carded.includes(item.id))),
    );
    expect(strip("explorer")).toEqual(strip("engineer"));
  });
});
