// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  DOCK_ORDER_KEY,
  loadDockOrder,
  moveDockItem,
  resolveDockOrder,
  saveDockOrder,
} from "@/components/shell/dock-order";

afterEach(() => window.localStorage.clear());

describe("resolveDockOrder", () => {
  const defaults = ["a", "b", "c"];

  it("uses a saved order that lists the same items", () => {
    expect(resolveDockOrder(defaults, ["c", "a", "b"])).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it.each([
    ["missing", null],
    ["an item was added", ["a", "b"]],
    ["an item was removed", ["a", "b", "c", "d"]],
    ["an unknown item", ["a", "b", "x"]],
    ["a duplicate", ["a", "a", "b"]],
  ])("falls back to the default when %s", (_name, saved) => {
    expect(resolveDockOrder(defaults, saved)).toEqual(defaults);
  });
});

describe("moveDockItem", () => {
  it("moves an item to a new index", () => {
    expect(moveDockItem(["a", "b", "c", "d"], "a", 2)).toEqual([
      "b",
      "c",
      "a",
      "d",
    ]);
    expect(moveDockItem(["a", "b", "c", "d"], "d", 0)).toEqual([
      "d",
      "a",
      "b",
      "c",
    ]);
  });

  it("leaves the order alone for an unknown item", () => {
    expect(moveDockItem(["a", "b"], "x", 0)).toEqual(["a", "b"]);
  });
});

describe("saved dock order", () => {
  it("persists for Engineer", () => {
    saveDockOrder("engineer", ["b", "a"]);

    expect(window.localStorage.getItem(DOCK_ORDER_KEY)).toBe('["b","a"]');
    expect(loadDockOrder("engineer")).toEqual(["b", "a"]);
  });

  it("is kept in memory only for Explorer", () => {
    saveDockOrder("explorer", ["b", "a"]);

    expect(window.localStorage.getItem(DOCK_ORDER_KEY)).toBeNull();
    expect(loadDockOrder("explorer")).toEqual(["b", "a"]);
  });

  it("is never saved for Recruiter", () => {
    saveDockOrder("recruiter", ["b", "a"]);

    expect(loadDockOrder("recruiter")).toBeNull();
  });

  it("ignores a corrupt stored value", () => {
    window.localStorage.setItem(DOCK_ORDER_KEY, "{not json");
    expect(loadDockOrder("engineer")).toBeNull();

    window.localStorage.setItem(DOCK_ORDER_KEY, '{"a":1}');
    expect(loadDockOrder("engineer")).toBeNull();
  });
});
