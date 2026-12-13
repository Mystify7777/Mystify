import { describe, expect, it } from "vitest";
import {
  EntityRuntime,
  MIN_GAP_MS,
  REACTION_DECAY_MS,
  appearanceCap,
  familiarity,
} from "./runtime";
import type { EntityDefinition, EntityEvent, EntityTrigger } from "./types";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const trigger = (
  id: string,
  type: string,
  over: Partial<EntityTrigger> = {},
): EntityTrigger => ({
  id,
  priority: 1,
  chance: 1,
  intervenes: false,
  test: (signal) => signal.type === type,
  ...over,
});

const knight = (triggers: EntityTrigger[]): EntityDefinition => ({
  entity: { id: "knight", name: "Knight", type: "KNIGHT" },
  availability: {
    recruiter: "easter-egg",
    explorer: "organic",
    engineer: "organic",
  },
  visibleMs: [1000, 1000],
  triggers,
  intervention: {
    durationMs: [2000, 2000],
    tailMs: 400,
    message: "the system has boundaries.",
  },
});

const fairy = (triggers: EntityTrigger[]): EntityDefinition => ({
  entity: { id: "fairy", name: "Fairy", type: "FAIRY" },
  availability: { recruiter: "none", explorer: "organic", engineer: "none" },
  visibleMs: [1000, 1000],
  triggers,
  intervention: {
    durationMs: [2000, 2000],
    tailMs: 0,
    message: "it was only curious.",
  },
});

function make(
  definitions: EntityDefinition[],
  mode: ObservatoryMode = "explorer",
  visit = 4,
  random = () => 0,
) {
  const messages: string[] = [];
  const events: EntityEvent[] = [];
  const runtime = new EntityRuntime({
    definitions,
    mode,
    visit,
    random,
    announce: (m) => messages.push(m),
  });
  runtime.subscribe((e) => events.push(e));
  return { runtime, messages, events };
}

describe("caps and familiarity", () => {
  it("follows the visit table and declines after visit 5", () => {
    expect([1, 2, 3, 4, 5, 9].map(appearanceCap)).toEqual([2, 3, 3, 4, 4, 4]);
    expect(familiarity(5)).toBe(1);
    expect([6, 7, 8].map(familiarity)).toEqual([0.85, 0.85 ** 2, 0.85 ** 3]);
    expect(familiarity(60)).toBe(0.25);
  });
});

describe("gates", () => {
  it("keeps Recruiter free of organic appearances even if a definition says organic", () => {
    const def = knight([trigger("t", "x")]);
    const { runtime } = make(
      [{ ...def, availability: { ...def.availability, recruiter: "organic" } }],
      "recruiter",
    );
    expect(runtime.report({ type: "x", at: 0 })).toMatchObject({
      outcome: "ignored",
      reason: "mode-unavailable",
    });
  });

  it("keeps Fairy out of Engineer and Knight out of nothing but Recruiter organics", () => {
    const { runtime } = make([fairy([trigger("t", "x")])], "engineer");
    expect(runtime.report({ type: "x", at: 0 })).toMatchObject({
      reason: "mode-unavailable",
    });
  });

  it("enforces the four-minute gap, start to start", () => {
    const { runtime } = make([knight([trigger("t", "x")])]);
    expect(runtime.report({ type: "x", at: 0 }).outcome).toBe("appeared");
    expect(runtime.report({ type: "x", at: MIN_GAP_MS - 1 })).toMatchObject({
      reason: "cooldown",
    });
    expect(runtime.report({ type: "x", at: MIN_GAP_MS }).outcome).toBe(
      "appeared",
    );
  });

  it("stops at the visit cap and counts it as a ceiling only", () => {
    const { runtime } = make([knight([trigger("t", "x")])], "explorer", 1);
    expect(runtime.report({ type: "x", at: 0 }).outcome).toBe("appeared");
    expect(runtime.report({ type: "x", at: MIN_GAP_MS }).outcome).toBe(
      "appeared",
    );
    expect(runtime.report({ type: "x", at: MIN_GAP_MS * 2 })).toMatchObject({
      reason: "cap-reached",
    });
  });

  it("is busy while an entity is present", () => {
    const { runtime } = make([knight([trigger("t", "x")])]);
    runtime.report({ type: "x", at: 0 });
    expect(runtime.report({ type: "x", at: 500 })).toMatchObject({
      reason: "busy",
    });
  });

  it("rolls chance with the familiarity factor and may not appear", () => {
    const { runtime } = make(
      [knight([trigger("t", "x", { chance: 0.5 })])],
      "explorer",
      4,
      () => 0.5,
    );
    expect(runtime.report({ type: "x", at: 0 })).toMatchObject({
      reason: "not-rolled",
    });
    const late = make(
      [knight([trigger("t", "x", { chance: 1 })])],
      "explorer",
      20,
      () => 0.3,
    );
    expect(late.runtime.report({ type: "x", at: 0 })).toMatchObject({
      reason: "not-rolled",
    });
  });
});

describe("collisions", () => {
  const defs = () => [
    knight([trigger("k-low", "x", { priority: 1 })]),
    fairy([trigger("f-high", "x", { priority: 5 })]),
  ];

  it("picks the highest priority and reports the rest as suppressed", () => {
    const { runtime } = make(defs());
    expect(runtime.report({ type: "x", at: 0 })).toEqual({
      outcome: "appeared",
      entityId: "fairy",
      triggerId: "f-high",
      intervention: false,
      suppressed: [{ entityId: "knight", triggerId: "k-low" }],
    });
  });

  it("breaks ties by registration order", () => {
    const { runtime } = make([
      knight([trigger("a", "x")]),
      fairy([trigger("b", "x")]),
    ]);
    expect(runtime.report({ type: "x", at: 0 })).toMatchObject({
      entityId: "knight",
    });
  });

  it("falls through to the next trigger when the winner fails its roll", () => {
    let n = 0;
    const rolls = [0.9, 0.1];
    const { runtime } = make(
      [
        knight([trigger("low", "x", { priority: 1 })]),
        fairy([trigger("high", "x", { priority: 5, chance: 0.4 })]),
      ],
      "explorer",
      4,
      () => rolls[n++] ?? 0,
    );
    expect(runtime.report({ type: "x", at: 0 })).toMatchObject({
      entityId: "knight",
      triggerId: "low",
    });
  });

  it("does not delete overlapping triggers: the loser still qualifies later", () => {
    const { runtime } = make(defs());
    runtime.report({ type: "x", at: 0 });
    runtime.advance(MIN_GAP_MS);
    expect(runtime.report({ type: "x", at: MIN_GAP_MS })).toMatchObject({
      entityId: "fairy",
    });
  });
});

describe("interventions", () => {
  const def = () =>
    knight([
      trigger("stress", "s", { intervenes: false }),
      trigger("forced", "f", { intervenes: true }),
    ]);

  it("lets a system-stress appearance through without intervention", () => {
    const { runtime, messages } = make([def()]);
    expect(runtime.report({ type: "s", at: 0 })).toMatchObject({
      outcome: "appeared",
      intervention: false,
    });
    expect(runtime.snapshot().intervention).toBeNull();
    expect(["the system noticed.", "something was here."]).toContain(
      messages[0],
    );
  });

  it("runs one intervention with its tail, then appearances only", () => {
    const { runtime, messages, events } = make([def()]);
    expect(runtime.report({ type: "f", at: 0 })).toMatchObject({
      intervention: true,
    });
    expect(messages).toEqual(["the system has boundaries."]);
    expect(runtime.snapshot().intervention).toMatchObject({
      entityVisible: true,
      releasesAt: 2400,
    });
    runtime.advance(2000);
    expect(runtime.snapshot().active).toBeNull();
    expect(runtime.snapshot().intervention).toMatchObject({
      entityVisible: false,
      releasesAt: 2400,
    });
    runtime.advance(2400);
    expect(runtime.snapshot().intervention).toBeNull();
    expect(events.map((e) => e.type)).toEqual([
      "appeared",
      "departed",
      "intervention-released",
    ]);
    const second = runtime.report({ type: "f", at: MIN_GAP_MS + 5000 });
    expect(second).toMatchObject({ outcome: "appeared", intervention: false });
  });

  it("keeps the limit per entity, not shared between entities", () => {
    const { runtime } = make([
      knight([trigger("k", "f", { intervenes: true })]),
      fairy([trigger("fa", "g", { intervenes: true })]),
    ]);
    expect(runtime.report({ type: "f", at: 0 })).toMatchObject({
      intervention: true,
    });
    expect(
      runtime.report({ type: "g", at: MIN_GAP_MS + 10_000 }),
    ).toMatchObject({ entityId: "fairy", intervention: true });
  });
});

describe("lifecycle cleanup", () => {
  it("emits changed after cleanup so subscribers never see a half-cleared state", () => {
    const { runtime } = make([
      knight([trigger("t", "x", { intervenes: true })]),
    ]);
    runtime.report({ type: "x", at: 0 });
    const seen: unknown[] = [];
    runtime.subscribe((event) => {
      if (event.type === "changed") seen.push(runtime.snapshot());
    });
    runtime.setMode("engineer", 100);
    runtime.setMode("explorer", 200);
    expect(seen[0]).toMatchObject({
      active: null,
      intervention: null,
      lingering: null,
    });
  });

  it("emits changed even when only a tail or lingering effect was cleared", () => {
    const { runtime, events } = make([
      knight([trigger("t", "x", { intervenes: true })]),
    ]);
    runtime.report({ type: "x", at: 0 });
    runtime.advance(2100);
    expect(runtime.snapshot().intervention).not.toBeNull();
    runtime.setMode("engineer", 2100);
    expect(events.at(-1)).toMatchObject({ type: "changed" });
    expect(runtime.snapshot()).toMatchObject({
      intervention: null,
      lingering: null,
    });
  });

  it("departs on schedule and lingers for the reaction decay", () => {
    const { runtime } = make([knight([trigger("t", "x")])]);
    runtime.report({ type: "x", at: 0 });
    expect(runtime.nextDeadline()).toBe(1000);
    runtime.advance(1000);
    expect(runtime.snapshot().lingering?.until).toBe(1000 + REACTION_DECAY_MS);
    runtime.advance(1000 + REACTION_DECAY_MS);
    expect(runtime.snapshot().lingering).toBeNull();
    expect(runtime.nextDeadline()).toBeNull();
  });

  it("clears entity, suppression and effects on mode change", () => {
    const { runtime, events } = make([
      knight([trigger("t", "x", { intervenes: true })]),
    ]);
    runtime.report({ type: "x", at: 0 });
    runtime.setMode("recruiter", 300);
    expect(runtime.snapshot()).toMatchObject({
      active: null,
      intervention: null,
      lingering: null,
    });
    expect(events.slice(1).map((e) => e.type)).toEqual([
      "departed",
      "intervention-released",
      "changed",
    ]);
    expect(events[1]).toMatchObject({ reason: "mode-change" });
    expect(runtime.nextDeadline()).toBeNull();
  });

  it("clears everything on dispose", () => {
    const { runtime } = make([knight([trigger("t", "x")])]);
    runtime.report({ type: "x", at: 0 });
    runtime.dispose(10);
    expect(runtime.snapshot().active).toBeNull();
    expect(runtime.nextDeadline()).toBeNull();
  });
});

describe("signal history for triggers", () => {
  it("counts only recent signals, even ones recorded while gated", () => {
    const chaos = trigger("overload", "chaos", {
      test: (signal, ctx) =>
        signal.type === "chaos" && ctx.count("chaos", 4000) >= 3,
    });
    const { runtime } = make([knight([chaos])]);
    expect(runtime.report({ type: "chaos", at: 0 }).outcome).toBe("ignored");
    expect(runtime.report({ type: "chaos", at: 3500 }).outcome).toBe("ignored");
    expect(runtime.report({ type: "chaos", at: 5000 }).outcome).toBe("ignored");
    expect(runtime.report({ type: "chaos", at: 6000 }).outcome).toBe(
      "appeared",
    );
  });
});

describe("seven-click Easter egg", () => {
  const both = () => [knight([]), fairy([])];

  it("Recruiter summons the Knight once per session", () => {
    const { runtime } = make(both(), "recruiter");
    expect(runtime.sevenClick(0)).toMatchObject({ entityId: "knight" });
    runtime.advance(5000);
    expect(runtime.sevenClick(10_000)).toMatchObject({
      reason: "easter-egg-used",
    });
  });

  it("Explorer picks the Fairy below 0.6 and the Knight above", () => {
    expect(
      make(both(), "explorer", 4, () => 0.59).runtime.sevenClick(0),
    ).toMatchObject({ entityId: "fairy" });
    expect(
      make(both(), "explorer", 4, () => 0.6).runtime.sevenClick(0),
    ).toMatchObject({ entityId: "knight" });
  });

  it("Engineer says stop. and summons nothing", () => {
    const { runtime, messages } = make(both(), "engineer");
    expect(runtime.sevenClick(0).outcome).toBe("ignored");
    expect(messages).toEqual(["stop."]);
    expect(runtime.snapshot().active).toBeNull();
  });

  it("does not restart the four-minute gap for the next organic appearance", () => {
    const { runtime } = make([knight([trigger("t", "x")])], "explorer", 4);
    runtime.sevenClick(0);
    runtime.advance(2000);
    expect(runtime.snapshot().active).toBeNull();
    expect(runtime.snapshot().intervention).toBeNull();
    expect(runtime.report({ type: "x", at: 2000 })).toMatchObject({
      outcome: "appeared",
    });
  });

  it("does not count against the organic cap or gap, and never intervenes", () => {
    const { runtime } = make(
      [knight([trigger("t", "x")])],
      "explorer",
      1,
      () => 0.99,
    );
    runtime.sevenClick(0);
    runtime.advance(2000);
    expect(runtime.snapshot().intervention).toBeNull();
    expect(
      make([knight([trigger("t", "x")])], "explorer", 1).runtime.report({
        type: "x",
        at: 0,
      }).outcome,
    ).toBe("appeared");
  });
});
