import { describe, expect, it } from "vitest";
import { ENGINE_ROOM_ACCEPTS, intentKey, placeForIntent } from "./intent";
import { engineRoomSources } from "./model";

const at = (kind: string, id: string) =>
  placeForIntent({ target: { kind, id } } as never, engineRoomSources);

describe("placeForIntent", () => {
  it("opens a project at its structure, leaving the rung to the visitor", () => {
    expect(at("project", "aquaveda-v1")).toEqual({
      place: { projectId: "aquaveda-v1", level: "Structure" },
      exact: false,
    });
  });

  it("opens a record on the rung that holds it, in its owning project", () => {
    expect(at("tradeoff", "devlens:tradeoff-sync-event-bus")).toEqual({
      place: { projectId: "devlens", level: "Tradeoffs" },
      exact: true,
    });
    expect(
      at("constraint", "cybershield:constraint-passive-trustscan"),
    ).toEqual({
      place: { projectId: "cybershield", level: "Constraints" },
      exact: true,
    });
  });

  it("names nothing for unknown ids, other kinds, or no intent", () => {
    expect(at("project", "nope")).toBeNull();
    expect(at("tradeoff", "nope")).toBeNull();
    expect(at("observation", "nope")).toBeNull();
    expect(at("pattern", "pat-01")).toBeNull();
    expect(placeForIntent(null, engineRoomSources)).toBeNull();
  });

  it("accepts only kinds it can show, and keys intents by target", () => {
    expect([...ENGINE_ROOM_ACCEPTS]).toEqual([
      "project",
      "constraint",
      "tradeoff",
      "observation",
    ]);
    expect(intentKey({ target: { kind: "project", id: "x" } })).toBe(
      "project:x",
    );
    expect(intentKey(null)).toBe("");
  });
});
