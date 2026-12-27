import { describe, expect, it } from "vitest";
import { EMPTY_DISCOVERY } from "@/features/observatory-index/types";
import { getWorld } from "@/features/observatory-index/world";

describe("the session contract", () => {
  it("starts empty, frozen, and survives being saved as JSON", () => {
    expect(EMPTY_DISCOVERY).toEqual({
      version: 1,
      catalogued: [],
      opened: [],
    });
    expect(Object.isFrozen(EMPTY_DISCOVERY)).toBe(true);
    expect(JSON.parse(JSON.stringify(EMPTY_DISCOVERY))).toEqual(
      EMPTY_DISCOVERY,
    );
  });

  it("is kept out of the world, which is read-only", () => {
    const world = getWorld();
    expect(Object.isFrozen(world)).toBe(true);
    expect(Object.isFrozen(world.nodes)).toBe(true);
    expect(Object.keys(world).sort()).toEqual([
      "connections",
      "nodes",
      "sectors",
    ]);
  });
});
