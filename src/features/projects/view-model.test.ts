import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import type { ObservatoryMode } from "@/state/use-observatory-store";
import {
  constraint,
  makeSources,
  populatedSources,
  project,
  tradeoff,
} from "@/features/projects/fixtures";
import {
  EMPTY_MESSAGES,
  buildProjectView,
  safeUrl,
  type ConstraintsLayer,
  type DecisionsLayer,
  type EvidenceLayer,
  type ProjectLayer,
} from "@/features/projects/view-model";

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

const layer = <T extends ProjectLayer["kind"]>(
  layers: ProjectLayer[],
  kind: T,
) =>
  layers.find((item) => item.kind === kind) as Extract<
    ProjectLayer,
    { kind: T }
  >;

describe("one engine renders every registry project", () => {
  it.each(getProjects().map((item) => [item.id]))(
    "%s builds in every mode with the same layer structure",
    (id) => {
      const record = getProjects().find((item) => item.id === id)!;

      for (const mode of MODES) {
        const view = buildProjectView(record, mode);
        const kinds = view.layers.map((item) => item.kind);

        expect(view.projectId).toBe(id);
        expect(kinds.slice(0, 4)).toEqual([
          "architecture",
          "decisions",
          "constraints",
          "evidence",
        ]);
        expect(view.header.name).toBe(record.name);
      }
    },
  );

  it("renders Mystify with no structural exception", () => {
    const mystify = getProjects().find((item) => item.id === "mystify")!;
    const cyber = getProjects().find((item) => item.id === "cybershield")!;

    const a = buildProjectView(mystify, "engineer").layers.map((l) => l.kind);
    const b = buildProjectView(cyber, "engineer").layers.map((l) => l.kind);

    expect(a).toEqual(b);
  });

  it("reports no deployment for Mystify instead of implying one", () => {
    const mystify = getProjects().find((item) => item.id === "mystify")!;
    const evidence = layer(
      buildProjectView(mystify, "recruiter").layers,
      "evidence",
    );

    expect(mystify.deployment).toBeUndefined();
    expect(evidence.deployment).toBeNull();
  });
});

describe("opening chain", () => {
  it("carries the locked entry question, thesis and identity from the registry", () => {
    const expected: Record<string, [string, string, string]> = {
      cybershield: [
        "Why should I trust this conclusion?",
        "Trust decisions should be explainable.",
        "Evidence Aggregation",
      ],
      halotask: [
        "What happens when the network disappears?",
        "Productivity software should survive interruption.",
        "Resilient Execution",
      ],
      stocksphere: [
        "How do you prevent one business from seeing another's data?",
        "Business software succeeds by modeling ownership correctly.",
        "Business Boundaries",
      ],
      "aquaveda-v1": [
        "How does information become coordinated action?",
        "Information should become coordinated action.",
        "Coordinated Systems",
      ],
      devlens: [
        "How do developers understand systems faster?",
        "Architecture should be observable.",
        "Developer Observability",
      ],
      mystify: [
        "Why does this portfolio exist?",
        "Truth exists before presentation.",
        "Ontological Design",
      ],
    };

    for (const [id, [question, thesis, identity]] of Object.entries(expected)) {
      const record = getProjects().find((item) => item.id === id)!;
      const { opening } = buildProjectView(record, "recruiter");

      expect(opening.entryQuestion).toBe(question);
      expect(opening.thesis).toBe(thesis);
      expect(opening.engineeringIdentity).toBe(identity);
    }
  });

  it("leaves capability absent rather than inventing it", () => {
    for (const record of getProjects()) {
      expect(
        buildProjectView(record, "recruiter").opening.capability,
      ).toBeNull();
    }
  });

  it("omits chain steps the registry lacks without breaking", () => {
    const view = buildProjectView(
      project(),
      "recruiter",
      makeSources({ projects: [project()] }),
    );

    expect(view.opening).toEqual({
      entryQuestion: null,
      thesis: null,
      engineeringIdentity: null,
      capability: null,
    });
    expect(view.header.name).toBe("Atlas");
  });
});

describe("one representative per status and category", () => {
  const sources = makeSources({ projects: [] });
  const header = (overrides: Parameters<typeof project>[0]) =>
    buildProjectView(project(overrides), "engineer", sources);

  it.each<[string, Partial<ProjectRecord>, string, string]>([
    [
      "ACTIVE",
      { status: "ACTIVE", lastActivityAt: "2026-11-30T10:00:00Z" },
      "Active",
      "Last activity 2026-11-30",
    ],
    [
      "COMPLETED",
      { status: "COMPLETED", completedAt: "2026-08-01T00:00:00Z" },
      "Completed",
      "Completed 2026-08-01",
    ],
    [
      "DORMANT",
      {
        status: "DORMANT",
        dormantSince: "2026-05-01T00:00:00Z",
        revivalCondition: "blocked by hosting cost",
      },
      "Dormant",
      "Dormant since 2026-05-01 · Revival: blocked by hosting cost",
    ],
    [
      "ARCHIVED",
      {
        status: "ARCHIVED",
        archivedAt: "2026-02-01T00:00:00Z",
        archiveReason: "superseded",
      },
      "Archived",
      "Archived 2026-02-01 · Reason: superseded",
    ],
  ])("renders %s lifecycle honestly", (_, overrides, label, detail) => {
    const view = header(overrides);

    expect(view.header.statusLabel).toBe(label);
    expect(view.header.statusDetail).toBe(detail);
  });

  it.each<[string, Partial<ProjectRecord>, [string, string], [string, string]]>(
    [
      [
        "APPLICATION",
        { type: "APPLICATION", uiSurface: "Web application" },
        ["Category", "Application"],
        ["Interface", "Web application"],
      ],
      [
        "SYSTEM",
        { type: "SYSTEM", consumers: ["Operators", "Analysts"] },
        ["Category", "System"],
        ["Consumers", "Operators, Analysts"],
      ],
      [
        "LIBRARY",
        {
          type: "LIBRARY",
          apiSurface: "Diagnostics API",
          packageManager: "npm",
        },
        ["Category", "Library"],
        ["API surface", "Diagnostics API"],
      ],
      [
        "EXPERIMENTAL_PLATFORM",
        {
          type: "EXPERIMENTAL_PLATFORM",
          investigationScope: "offline-first sync",
        },
        ["Category", "Experimental platform"],
        ["Investigation scope", "offline-first sync"],
      ],
    ],
  )(
    "renders %s typed depth in Architecture",
    (_, overrides, category, depthFact) => {
      const architecture = layer(header(overrides).layers, "architecture");

      expect(architecture.facts).toContainEqual({
        label: category[0],
        value: category[1],
      });
      expect(architecture.facts).toContainEqual({
        label: depthFact[0],
        value: depthFact[1],
      });
      expect(architecture.emptyMessage).toBeNull();
    },
  );
});

describe("AquaVeda evolution", () => {
  const view = (id: string, mode: ObservatoryMode = "explorer") =>
    buildProjectView(
      getProjects().find((item) => item.id === id)!,
      mode,
    );
  const chain = (id: string) => layer(view(id).layers, "evolution").nodes;

  it("renders v0 → v1 → v2 in order from any version", () => {
    for (const id of ["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"]) {
      expect(chain(id).map((node) => node.id)).toEqual([
        "aquaveda-v0",
        "aquaveda-v1",
        "aquaveda-v2",
      ]);
      expect(chain(id).map((node) => node.versionLabel)).toEqual([
        "v0",
        "v1",
        "v2",
      ]);
    }
  });

  it("marks only the version being viewed as current", () => {
    for (const id of ["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"]) {
      const current = chain(id).filter((node) => node.isCurrent);

      expect(current.map((node) => node.id)).toEqual([id]);
    }
  });

  it("keeps each version's own status and summary instead of flattening them", () => {
    const nodes = chain("aquaveda-v1");

    expect(nodes.map((node) => node.statusLabel)).toEqual([
      "Archived",
      "Dormant",
      "Active",
    ]);
    expect(new Set(nodes.map((node) => node.summary)).size).toBe(3);
  });

  it("appears only for projects that evolved", () => {
    for (const id of [
      "cybershield",
      "halotask",
      "stocksphere",
      "devlens",
      "mystify",
    ]) {
      expect(view(id).layers.map((l) => l.kind)).not.toContain("evolution");
    }
  });

  it("is bounded in Recruiter: no per-version summaries", () => {
    const nodes = layer(
      view("aquaveda-v1", "recruiter").layers,
      "evolution",
    ).nodes;

    expect(nodes.every((node) => node.summary === null)).toBe(true);
    expect(nodes).toHaveLength(3);
  });
});

describe("honest empty states", () => {
  it("states plainly when no decisions or constraints are recorded", () => {
    const halotask = getProjects().find((item) => item.id === "halotask")!;
    const { layers } = buildProjectView(halotask, "engineer");

    expect(layer(layers, "decisions").emptyMessage).toBe(
      EMPTY_MESSAGES.decisions,
    );
    expect(layer(layers, "decisions").summary).toBe("None recorded");
    expect(layer(layers, "constraints").emptyMessage).toBe(
      EMPTY_MESSAGES.constraints,
    );
  });

  it("states plainly when a project has no evidence at all", () => {
    const hollow = project({ id: "hollow", name: "Hollow" });
    const { layers } = buildProjectView(
      hollow,
      "engineer",
      makeSources({ projects: [hollow] }),
    );

    expect(layer(layers, "evidence").emptyMessage).toBe(
      EMPTY_MESSAGES.evidence,
    );
    expect(layer(layers, "evidence").summary).toBe("None recorded");
  });

  it("reports a missing deployment instead of implying one", () => {
    const aquaveda = getProjects().find((item) => item.id === "aquaveda-v1")!;
    const evidence = layer(
      buildProjectView(aquaveda, "recruiter").layers,
      "evidence",
    );

    expect(evidence.deployment).toBeNull();
    expect(evidence.emptyMessage).toBeNull();
  });

  it("has no empty message once something is recorded", () => {
    const { layers } = buildProjectView(
      project(),
      "engineer",
      populatedSources(),
    );

    expect(layer(layers, "decisions").emptyMessage).toBeNull();
    expect(layer(layers, "constraints").emptyMessage).toBeNull();
    expect(layer(layers, "evidence").emptyMessage).toBeNull();
  });
});

describe("mode-aware depth over the same truth", () => {
  const view = (mode: ObservatoryMode) =>
    buildProjectView(
      project({ technologies: ["React"] }),
      mode,
      populatedSources(),
    );
  const decisions = (mode: ObservatoryMode) =>
    layer(view(mode).layers, "decisions") as DecisionsLayer;
  const constraints = (mode: ObservatoryMode) =>
    layer(view(mode).layers, "constraints") as ConstraintsLayer;
  const evidence = (mode: ObservatoryMode) =>
    layer(view(mode).layers, "evidence") as EvidenceLayer;

  it("Recruiter is intentionally bounded", () => {
    expect(decisions("recruiter").items).toHaveLength(3);
    expect(decisions("recruiter").hiddenCount).toBe(2);
    expect(
      decisions("recruiter").items.every((item) => item.rationale === null),
    ).toBe(true);
    expect(
      decisions("recruiter").items.every((item) => item.statusLabel === null),
    ).toBe(true);
    expect(constraints("recruiter").items).toHaveLength(3);
    expect(constraints("recruiter").hiddenCount).toBe(1);
    expect(
      constraints("recruiter").items.every((item) => item.fields.length === 0),
    ).toBe(true);
    expect(evidence("recruiter").observations).toMatchObject({
      depth: "count",
      count: 3,
      items: [],
    });
  });

  it("Explorer shows full discovery depth without Engineer anatomy", () => {
    expect(decisions("explorer").items).toHaveLength(5);
    expect(decisions("explorer").hiddenCount).toBe(0);
    expect(decisions("explorer").items[0].rationale).toBe(
      "Rationale for decision 1.",
    );
    expect(decisions("explorer").items[0].statusLabel).toBe("Accepted");
    expect(constraints("explorer").items).toHaveLength(4);
    expect(evidence("explorer").observations.items).toHaveLength(3);
    expect(evidence("explorer").observations.items[0].typeLabel).toBe(
      "Runtime signal",
    );
  });

  it("Engineer sees full evidence including anatomy", () => {
    expect(decisions("engineer").items[0].identifier).toBe("atlas:tradeoff-1");
    expect(constraints("engineer").items[0].identifier).toBe(
      "atlas:constraint-1",
    );
    expect(constraints("engineer").items[0].fields).toContainEqual({
      label: "Limit",
      value: "512 MB",
    });
    const first = evidence("engineer").observations.items[0];
    expect(first.identifier).toBe("obs-3");
    expect(first.observer).toBe("engine audit-engine");
    expect(first.provenance).toBe("ci · system audit");
    expect(first.metadataKeys).toEqual(["latencyMs"]);
    expect(layer(view("engineer").layers, "architecture").facts).toContainEqual(
      {
        label: "Registry id",
        value: "atlas",
      },
    );
  });

  it("never leaks Engineer-only anatomy into Recruiter or Explorer", () => {
    for (const mode of ["recruiter", "explorer"] as const) {
      const text = JSON.stringify(view(mode));

      for (const anatomy of [
        "atlas:tradeoff",
        "atlas:constraint",
        "obs-",
        "audit-engine",
        "system audit",
        "latencyMs",
        "project:atlas",
        "Registry id",
        "Type code",
        "RELIABILITY",
        "APPLICATION",
        "512 MB",
        "Render free tier",
      ]) {
        expect(text, `${mode} leaked ${anatomy}`).not.toContain(anatomy);
      }
    }
  });

  it("changes only presentation: header and opening are identical in every mode", () => {
    const [a, b, c] = MODES.map(view);

    expect(a.header).toEqual(b.header);
    expect(b.header).toEqual(c.header);
    expect(a.opening).toEqual(c.opening);
  });

  it("lower modes are strict subsets of higher modes", () => {
    const names = (mode: ObservatoryMode) =>
      decisions(mode).items.map((item) => item.name);

    expect(names("engineer")).toEqual(
      expect.arrayContaining(names("explorer")),
    );
    expect(names("explorer")).toEqual(
      expect.arrayContaining(names("recruiter")),
    );
  });

  it("orders observations newest first", () => {
    expect(
      evidence("engineer").observations.items.map((item) => item.identifier),
    ).toEqual(["obs-3", "obs-2", "obs-1"]);
  });

  it("only shows project-owned records", () => {
    const sources = makeSources({
      projects: [project(), project({ id: "other", name: "Other" })],
      tradeoffs: [
        tradeoff(1),
        tradeoff(1, { id: "other:tradeoff-1", name: "Not Atlas" }),
      ],
      constraints: [constraint(1)],
    });
    const { layers } = buildProjectView(project(), "engineer", sources);

    expect(
      (layer(layers, "decisions") as DecisionsLayer).items.map(
        (item) => item.name,
      ),
    ).toEqual(["Decision 1"]);
  });
});

describe("link safety", () => {
  it("only renders http(s) URLs", () => {
    expect(safeUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(safeUrl("http://example.com")).toBe("http://example.com");
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("data:text/html,x")).toBeNull();
    expect(safeUrl(undefined)).toBeNull();
  });

  it("drops unsafe deployment and project links from the model", () => {
    const risky = project({
      deployment: {
        platform: "VERCEL",
        environment: "PRODUCTION",
        url: "javascript:alert(1)",
      },
      links: [
        { type: "DEMO", url: "javascript:alert(2)", label: "Bad" },
        {
          type: "DOCUMENTATION",
          url: "https://docs.example.com",
          label: "Docs",
        },
      ],
    });
    const evidence = layer(
      buildProjectView(risky, "recruiter", makeSources({ projects: [risky] }))
        .layers,
      "evidence",
    );

    expect(evidence.deployment?.url).toBeNull();
    expect(evidence.links).toEqual([
      { label: "Docs", url: "https://docs.example.com" },
    ]);
  });
});

describe("Decision sources", () => {
  const decisions = (id: string, mode: ObservatoryMode) => {
    const record = getProjects().find((item) => item.id === id)!;
    const layer = buildProjectView(record, mode).layers.find(
      (item) => item.kind === "decisions",
    );
    return layer?.kind === "decisions" ? layer.items : [];
  };

  it("moves URLs written into a rationale into the decision's sources", () => {
    for (const id of ["cybershield", "devlens", "aquaveda-v2"]) {
      for (const item of decisions(id, "engineer")) {
        expect(item.rationale).not.toMatch(/https?:\/\//);
        expect(item.sources.length).toBeGreaterThan(0);
        const urls = item.sources.map((link) => link.url);
        expect(new Set(urls).size).toBe(urls.length);
      }
    }
  });

  it("does not list one file twice at two commits", () => {
    const files = decisions("aquaveda-v2", "engineer").flatMap((item) =>
      item.sources
        .filter((link) => link.url.includes("ADR-0014"))
        .map((link) => link.url),
    );
    expect(files).toHaveLength(1);
  });
});
