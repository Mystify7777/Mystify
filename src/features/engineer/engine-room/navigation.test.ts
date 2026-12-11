import { describe, expect, it } from "vitest";
import { back, go, start, TRAIL_LIMIT } from "./navigation";

describe("Engine Room navigation", () => {
  it("records jumps so they can be undone, in order", () => {
    let nav = start("aquaveda-v0", "History");
    nav = go(nav, { projectId: "aquaveda-v1" }, { record: true });
    nav = go(nav, { projectId: "aquaveda-v2" }, { record: true });
    expect(nav.trail.map((place) => place.projectId)).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
    ]);
    nav = back(nav);
    expect(nav.place).toEqual({ projectId: "aquaveda-v1", level: "History" });
    nav = back(back(nav));
    expect(nav.place.projectId).toBe("aquaveda-v0");
    expect(back(nav)).toBe(nav);
  });

  it("does not record moves along the ladder, or moves to where it already is", () => {
    const nav = start("devlens");
    const moved = go(nav, { level: "Tradeoffs" }, { record: false });
    expect(moved.place.level).toBe("Tradeoffs");
    expect(moved.trail).toEqual([]);
    expect(go(moved, { level: "Tradeoffs" }, { record: true })).toBe(moved);
  });

  it("keeps the rung when the project changes, and bounds the trail", () => {
    let nav = start("a", "Constraints");
    for (let i = 0; i < TRAIL_LIMIT + 5; i++)
      nav = go(nav, { projectId: `p${i}` }, { record: true });
    expect(nav.place.level).toBe("Constraints");
    expect(nav.trail).toHaveLength(TRAIL_LIMIT);
  });
});
