import { describe, expect, it } from "vitest";
import { getProject } from "@/data/registry/store";
import { INVESTIGATIONS } from "./registry";
import { investigationRecord, jsonForScript } from "./machine";

describe.each(INVESTIGATIONS.map((item) => [item.id, item] as const))(
  "investigation %s",
  (_id, item) => {
    it("refers to a project that exists, by id", () => {
      expect(getProject(item.projectId)).toBeDefined();
    });

    it("names the same repository as the registry record", () => {
      const repository = getProject(item.projectId)?.repository;
      expect(item.source.repository).toBe(
        `https://github.com/${repository?.owner}/${repository?.repo}`,
      );
    });

    it("pins every piece of evidence to the full revision it was read at", () => {
      expect(item.source.revision).toMatch(/^[0-9a-f]{40}$/);
      expect(item.steps.length).toBeGreaterThan(0);
      for (const step of item.steps) {
        expect(step.evidence.length, step.id).toBeGreaterThan(0);
        for (const link of step.evidence)
          expect(
            link.href.startsWith(
              `${item.source.repository}/blob/${item.source.revision}/`,
            ),
            link.href,
          ).toBe(true);
      }
    });

    it("has unique step and scenario ids and labels every step", () => {
      const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
      expect(ids(item.steps).size).toBe(item.steps.length);
      expect(ids(item.model.scenarios).size).toBe(item.model.scenarios.length);
      for (const step of item.steps) expect(step.basis).toBeTruthy();
    });

    it("never calls a model or an explanation an observation", () => {
      expect(JSON.stringify(item)).not.toMatch(
        /\bobserved\b|\blive (data|telemetry|state)\b|telemetry/i,
      );
    });

    it("states what was run, or that nothing was, and keeps its limits", () => {
      expect(item.limits.length).toBeGreaterThan(0);
      if (item.verification.lines.length === 0)
        expect(item.limits.join(" ")).toMatch(/No tests were run/);
      else expect(item.verification.ranOn).toBeTruthy();
    });

    it("serialises completely and safely for a script element", () => {
      const record = investigationRecord(item);
      expect(record.schema).toBe("mystify.investigation/1");
      expect(JSON.parse(jsonForScript(record))).toEqual(
        JSON.parse(JSON.stringify(record)),
      );
      expect(jsonForScript({ text: "</script><b>" })).not.toContain(
        "</script>",
      );
    });
  },
);

describe("HaloTask Pro: the queue is a promise", () => {
  const halo = INVESTIGATIONS.find((i) => i.id === "halotask-queue-promise")!;

  it("keeps its five stages and six outcomes", () => {
    expect(halo.steps.map((step) => step.name)).toEqual([
      "Save locally",
      "Queue intent",
      "Bind identity",
      "Send safely",
      "Reconcile",
    ]);
    expect(halo.model.scenarios.map((scenario) => scenario.id)).toEqual([
      "ack",
      "lost",
      "expired",
      "switch",
      "refused",
      "conflict",
    ]);
  });

  it("reports the runs it names with their date, and no story review date it lacks", () => {
    expect(halo.verification.ranOn).toBe("10 December 2026");
    expect(halo.verification.lines).toHaveLength(2);
    expect(halo.source.storyReviewed).toBeUndefined();
  });
});

describe("CyberShield: a score that knows what it doesn't know", () => {
  const trust = INVESTIGATIONS.find(
    (i) => i.id === "cybershield-trustscan-confidence",
  )!;

  it("models the cases the scoring code distinguishes", () => {
    expect(trust.model.scenarios.map((scenario) => scenario.id)).toEqual([
      "all-answered",
      "reputation-down",
      "two-down",
      "flagged",
    ]);
  });

  it("keeps every modeled score inside its confidence cap", () => {
    const caps = { High: 100, Medium: 89, Low: 75 } as const;
    for (const scenario of trust.model.scenarios) {
      const [frame] = scenario.frames;
      const fact = (label: string) =>
        frame!.facts.find((item) => item.label === label)!.value;
      const confidence = fact("Confidence").split(" ")[0] as keyof typeof caps;
      const raw = Number(fact("Raw total").split("= ")[1]);
      expect(Number(fact("Score")), scenario.id).toBe(
        Math.min(Math.max(raw, 0), caps[confidence]),
      );
    }
  });

  it("shows that missing evidence alone changes the result", () => {
    const frameOf = (id: string) =>
      trust.model.scenarios.find((s) => s.id === id)!.frames[0]!;
    const value = (id: string, label: string) =>
      frameOf(id).facts.find((item) => item.label === label)!.value;
    expect(value("reputation-down", "Raw total")).toBe(
      value("all-answered", "Raw total"),
    );
    expect(value("reputation-down", "Verdict")).not.toBe(
      value("all-answered", "Verdict"),
    );
  });
});
