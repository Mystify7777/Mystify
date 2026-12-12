import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import type { ConstraintRecord, ProjectRecord } from "@/data/registry/types";
import { LAB_STATE_BY_STATUS, isLabWork } from "@/features/lab/lab-state";
import {
  buildLabView,
  type LabSources,
  type LabView,
} from "@/features/lab/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];
const laneOf = (view: LabView, id: string) =>
  view.lanes.find((lane) => lane.id === id);
const idsIn = (view: LabView, id: string) =>
  laneOf(view, id)?.items.map((item) => item.id) ?? [];
const allItems = (view: LabView) => view.lanes.flatMap((lane) => lane.items);

describe("Lab view (real registry)", () => {
  it("represents DevLens as active development", () => {
    for (const mode of MODES) {
      const view = buildLabView({ mode });
      expect(idsIn(view, "in-progress")).toContain("devlens");
      const item = allItems(view).find((entry) => entry.id === "devlens");
      expect(item).toMatchObject({
        state: "in-progress",
        stateLabel: "In progress",
        statusLabel: "Active",
        experimental: false,
      });
    }
  });

  it("represents AquaVeda v2 as the successor to v1, as recorded", () => {
    for (const mode of MODES) {
      const item = allItems(buildLabView({ mode })).find(
        (entry) => entry.id === "aquaveda-v2",
      );
      expect(item?.state).toBe("in-progress");
      expect(item?.succeeds).toMatchObject({
        id: "aquaveda-v1",
        label: "AquaVeda v1",
        state: "deferred",
      });
      expect(item?.succeededBy).toBeNull();
    }
  });

  it("derives every item's state from registry status, in every mode", () => {
    const byId = new Map(getProjects().map((project) => [project.id, project]));
    for (const mode of MODES) {
      for (const item of allItems(buildLabView({ mode }))) {
        const record = byId.get(item.id)!;
        expect(item.state).toBe(LAB_STATE_BY_STATUS[record.status]);
      }
    }
  });

  it("lists exactly the registry's Lab work, and each project once", () => {
    const expected = getProjects()
      .filter(isLabWork)
      .map((project) => project.id)
      .sort();
    for (const mode of MODES) {
      const ids = allItems(buildLabView({ mode })).map((item) => item.id);
      expect(ids.sort()).toEqual(expected);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("keeps planned work visibly unfinished and apart from in-progress", () => {
    const view = buildLabView({ mode: "explorer" });
    expect(idsIn(view, "planned")).toEqual(["good-finds"]);
    expect(idsIn(view, "in-progress")).not.toContain("good-finds");
  });

  it("does not list finished or archived work as Lab work", () => {
    const ids = allItems(buildLabView({ mode: "engineer" })).map((i) => i.id);
    for (const finished of ["cybershield", "stocksphere", "aquaveda-v0"]) {
      expect(ids).not.toContain(finished);
    }
  });

  it("lists AquaVeda v1 as deferred work, since it is on hiatus", () => {
    const ids = allItems(buildLabView({ mode: "engineer" })).map((i) => i.id);

    expect(ids).toContain("aquaveda-v1");
  });

  it("states honestly that nothing is experimental, and only AquaVeda v1 is deferred", () => {
    const view = buildLabView({ mode: "explorer" });
    expect(laneOf(view, "experimental")?.items).toEqual([]);
    expect(laneOf(view, "experimental")?.emptyMessage).toContain(
      "No unfinished project in the registry is classified as experimental.",
    );
    expect(laneOf(view, "deferred")?.items.map((item) => item.id)).toEqual([
      "aquaveda-v1",
    ]);
  });

  it("hides empty lanes for Recruiter only", () => {
    expect(
      buildLabView({ mode: "recruiter" }).lanes.map((lane) => lane.id),
    ).toEqual(["in-progress", "deferred", "planned"]);
    for (const mode of ["explorer", "engineer"] as const) {
      expect(buildLabView({ mode }).lanes.map((lane) => lane.id)).toEqual([
        "in-progress",
        "experimental",
        "deferred",
        "planned",
      ]);
    }
  });

  it("never fabricates progress figures", () => {
    for (const mode of MODES) {
      expect(JSON.stringify(buildLabView({ mode }))).not.toMatch(/\d\s*%/);
    }
  });

  it("changes depth by mode without changing which work exists", () => {
    const recruiter = buildLabView({ mode: "recruiter" });
    const explorer = buildLabView({ mode: "explorer" });
    const engineer = buildLabView({ mode: "engineer" });

    const find = (view: LabView) =>
      allItems(view).find((item) => item.id === "devlens")!;
    const record = getProjects().find((project) => project.id === "devlens")!;

    expect(find(recruiter).summary).toBeNull();
    expect(find(recruiter).anatomy).toBeNull();
    // Explorer reads the registry's own text; the Lab restates nothing.
    expect(find(explorer).summary).toBe(record.summary);
    expect(find(explorer).thesis).toBe(record.thesis);
    expect(find(explorer).anatomy).toBeNull();
    expect(find(engineer).anatomy).toMatchObject({
      identifier: "devlens",
      statusCode: "ACTIVE",
      typeCode: "LIBRARY",
    });
    expect(laneOf(recruiter, "in-progress")?.rule).toBeNull();
    expect(laneOf(engineer, "in-progress")?.rule).toContain("status = ACTIVE");
  });

  it("states missing linked records plainly in Engineer, and pads nowhere else", () => {
    const anatomy = allItems(buildLabView({ mode: "engineer" })).find(
      (item) => item.id === "sweety",
    )!.anatomy!;
    expect(anatomy.constraints).toEqual([]);
    expect(anatomy.tradeoffs).toEqual([]);
    expect(anatomy.observations).toEqual([]);
    // Only projects that actually have records show a linked summary.
    const withRecords = ["cybershield", "devlens", "aquaveda-v2"];
    for (const item of allItems(buildLabView({ mode: "explorer" }))) {
      expect(item.linked === null, item.id).toBe(
        !withRecords.includes(item.id),
      );
    }
  });

  it("points at finished work without listing it", () => {
    expect(buildLabView({ mode: "recruiter" }).elsewhere).toBeNull();
    expect(buildLabView({ mode: "explorer" }).elsewhere).toEqual({
      implemented: 2,
    });
  });
});

describe("Lab focus and intent (real registry)", () => {
  it("focuses a Lab project and carries the full lineage in Explorer+", () => {
    const view = buildLabView({
      mode: "explorer",
      intent: { target: { kind: "project", id: "aquaveda-v2" } },
    });
    expect(view.focus?.inLab).toBe(true);
    expect(view.focus?.item.lineage?.map((n) => [n.id, n.state])).toEqual([
      ["aquaveda-v0", "archived"],
      ["aquaveda-v1", "deferred"],
      ["aquaveda-v2", "in-progress"],
    ]);
  });

  it("omits the lineage chain in Recruiter but keeps the successor line", () => {
    const view = buildLabView({
      mode: "recruiter",
      intent: { target: { kind: "project", id: "aquaveda-v2" } },
    });
    expect(view.focus?.item.lineage).toBeNull();
    expect(view.focus?.item.succeeds?.id).toBe("aquaveda-v1");
  });

  it("shows a real but non-Lab project with an explanation, not silently", () => {
    const view = buildLabView({
      mode: "explorer",
      intent: { target: { kind: "project", id: "aquaveda-v0" } },
    });
    expect(view.focus?.inLab).toBe(false);
    expect(view.focus?.item.state).toBe("archived");
    expect(view.focus?.outsideLabNote).toContain("Not Lab work");
    expect(view.focus?.outsideLabNote).toContain("Archived");
  });

  it("reports an unknown project instead of dropping it", () => {
    const view = buildLabView({
      mode: "explorer",
      intent: { target: { kind: "project", id: "nope" } },
    });
    expect(view.focus).toBeNull();
    expect(view.notice).toEqual({
      kind: "not-found",
      message: "This project is not in the registry.",
    });
  });

  it("reports an unsupported target kind", () => {
    const view = buildLabView({
      mode: "engineer",
      intent: { target: { kind: "pattern", id: "pat-01" } },
    });
    expect(view.notice?.message).toBe("Lab does not show pattern links.");
  });

  it("uses the Recruiter fallback when no mode is selected", () => {
    expect(buildLabView({ mode: null }).mode).toBe("recruiter");
  });
});

describe("Lab view (fixtures for paths the real registry does not reach)", () => {
  const make = (
    id: string,
    extra: Partial<ProjectRecord> = {},
  ): ProjectRecord => ({
    id,
    name: id.toUpperCase(),
    summary: `${id} summary`,
    type: "APPLICATION",
    status: "ACTIVE",
    ...extra,
  });

  const constraint = (id: string, name: string): ConstraintRecord => ({
    id,
    name,
    summary: `${name} summary`,
    type: "TECHNICAL",
  });

  const sourcesFor = (
    records: ProjectRecord[],
    linked: { constraints?: ConstraintRecord[] } = {},
  ): LabSources => {
    const byId = new Map(records.map((record) => [record.id, record]));
    return {
      getProjects: () => records,
      getProject: (id) => byId.get(id),
      getConstraintsByProject: (id) =>
        (linked.constraints ?? []).filter((c) => c.id.startsWith(`${id}:`)),
      getTradeoffsByProject: () => [],
      getObservationsByProject: () => [],
    };
  };

  it("places a dormant project in Deferred with its recorded revival condition", () => {
    const records = [
      make("paused", {
        status: "DORMANT",
        dormantSince: "2026-09-01T00:00:00Z",
        revivalCondition: "A second maintainer joins.",
      }),
    ];
    const view = buildLabView({ mode: "explorer" }, sourcesFor(records));
    const [item] = laneOf(view, "deferred")!.items;
    expect(item.state).toBe("deferred");
    expect(item.deferral).toEqual({
      since: "2026-09-01",
      revivalCondition: "A second maintainer joins.",
    });
  });

  it("does not invent a revival condition for a dormant project without one", () => {
    const records = [make("paused", { status: "DORMANT" })];
    const view = buildLabView({ mode: "explorer" }, sourcesFor(records));
    expect(laneOf(view, "deferred")!.items[0].deferral).toBeNull();
  });

  it("lists an unfinished experiment once, in Experimental, with its own status", () => {
    const records = [
      make("exp-a", { category: "EXPERIMENT" }),
      make("exp-b", {
        type: "EXPERIMENTAL_PLATFORM",
        status: "PLANNED",
      }),
      make("plain"),
    ];
    const view = buildLabView({ mode: "recruiter" }, sourcesFor(records));
    expect(idsIn(view, "experimental")).toEqual(["exp-a", "exp-b"]);
    expect(idsIn(view, "in-progress")).toEqual(["plain"]);
    expect(idsIn(view, "planned")).toEqual([]);
    expect(
      laneOf(view, "experimental")!.items.map((item) => item.stateLabel),
    ).toEqual(["In progress", "Planned"]);
  });

  it("never lists completed work, even when classified experimental", () => {
    const records = [
      make("done-exp", { category: "EXPERIMENT", status: "COMPLETED" }),
      make("done-platform", {
        type: "EXPERIMENTAL_PLATFORM",
        status: "COMPLETED",
      }),
      make("live"),
    ];
    for (const mode of MODES) {
      const view = buildLabView({ mode }, sourcesFor(records));
      expect(allItems(view).map((item) => item.id)).toEqual(["live"]);
    }
    // It is accounted for as finished work, not silently dropped.
    expect(
      buildLabView({ mode: "explorer" }, sourcesFor(records)).elsewhere,
    ).toEqual({ implemented: 2 });
  });

  it("explains a completed experiment when it is reached by link", () => {
    const records = [
      make("done-exp", { category: "EXPERIMENT", status: "COMPLETED" }),
    ];
    const view = buildLabView(
      {
        mode: "explorer",
        intent: { target: { kind: "project", id: "done-exp" } },
      },
      sourcesFor(records),
    );
    expect(view.focus?.inLab).toBe(false);
    expect(view.focus?.item.state).toBe("implemented");
    expect(view.focus?.outsideLabNote).toContain("Not Lab work");
  });

  it("places every status x classification as specified", () => {
    const expected: Record<string, string | null> = {
      "ACTIVE/plain": "in-progress",
      "ACTIVE/experiment": "experimental",
      "DORMANT/plain": "deferred",
      "DORMANT/experiment": "experimental",
      "PLANNED/plain": "planned",
      "PLANNED/experiment": "experimental",
      "COMPLETED/plain": null,
      "COMPLETED/experiment": null,
      "ARCHIVED/plain": null,
      "ARCHIVED/experiment": null,
    };
    for (const [key, lane] of Object.entries(expected)) {
      const [status, kind] = key.split("/");
      const records = [
        make("p", {
          status: status as ProjectRecord["status"],
          ...(kind === "experiment" ? { category: "EXPERIMENT" as const } : {}),
        }),
      ];
      const view = buildLabView({ mode: "engineer" }, sourcesFor(records));
      const placed = view.lanes.find((l) => l.items.length > 0)?.id ?? null;
      expect([key, placed]).toEqual([key, lane]);
    }
  });

  it("never lists archived work, even if classified experimental", () => {
    const records = [
      make("old", { category: "EXPERIMENT", status: "ARCHIVED" }),
    ];
    expect(
      allItems(buildLabView({ mode: "engineer" }, sourcesFor(records))),
    ).toEqual([]);
  });

  it("shows linked-record counts in Explorer and titles in Engineer, only when recorded", () => {
    const records = [make("p")];
    const linked = { constraints: [constraint("p:c1", "Offline first")] };

    const explorer = buildLabView(
      { mode: "explorer" },
      sourcesFor(records, linked),
    );
    expect(allItems(explorer)[0].linked).toEqual({
      constraints: 1,
      tradeoffs: 0,
      observations: 0,
    });

    const engineer = buildLabView(
      { mode: "engineer" },
      sourcesFor(records, linked),
    );
    expect(allItems(engineer)[0].anatomy?.constraints).toEqual([
      "Offline first",
    ]);

    const recruiter = buildLabView(
      { mode: "recruiter" },
      sourcesFor(records, linked),
    );
    expect(allItems(recruiter)[0].linked).toBeNull();
    expect(allItems(recruiter)[0].anatomy).toBeNull();
  });

  it("ignores a dangling successor link instead of inventing a project", () => {
    const records = [make("p", { successor: "ghost" })];
    const [item] = allItems(
      buildLabView({ mode: "explorer" }, sourcesFor(records)),
    );
    expect(item.succeededBy).toBeNull();
    expect(item.lineage).toBeNull();
  });

  it("reports an empty registry", () => {
    const view = buildLabView({ mode: "recruiter" }, sourcesFor([]));
    expect(view.lanes).toEqual([]);
    expect(view.total).toBe(0);
  });
});
