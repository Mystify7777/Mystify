// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clearRecents,
  COMMAND_RECENTS_KEY,
  loadRecents,
  recordRecent,
  resetRecentsMemory,
} from "@/components/shell/command-recents";

beforeEach(() => {
  window.localStorage.clear();
  resetRecentsMemory();
});
afterEach(() => window.localStorage.clear());

describe("command recents", () => {
  it("keeps each mode's list separate, newest first, without repeats", () => {
    recordRecent("recruiter", "a.open", 1);
    recordRecent("recruiter", "b.open", 2);
    recordRecent("recruiter", "a.open", 3);
    recordRecent("engineer", "c.open", 4);

    expect(loadRecents("recruiter")).toEqual([
      { id: "a.open", at: 3 },
      { id: "b.open", at: 2 },
    ]);
    expect(loadRecents("engineer")).toEqual([{ id: "c.open", at: 4 }]);
    expect(loadRecents("explorer")).toEqual([]);
  });

  it("stops at eight and stores only IDs and times", () => {
    for (let index = 0; index < 11; index += 1) {
      recordRecent("explorer", `x.open.${index}`, index);
    }
    expect(loadRecents("explorer")).toHaveLength(8);
    expect(loadRecents("explorer")[0].id).toBe("x.open.10");
    const raw = window.localStorage.getItem(COMMAND_RECENTS_KEY) ?? "";
    expect(Object.keys(JSON.parse(raw).explorer[0]).sort()).toEqual([
      "at",
      "id",
    ]);
  });

  it("clears only the mode asked for", () => {
    recordRecent("recruiter", "a.open", 1);
    recordRecent("engineer", "b.open", 2);
    clearRecents("recruiter");
    expect(loadRecents("recruiter")).toEqual([]);
    expect(loadRecents("engineer")).toHaveLength(1);
  });

  it("ignores malformed stored data", () => {
    for (const bad of [
      "{not json",
      "null",
      "[]",
      '{"recruiter":"x"}',
      '{"recruiter":[1,{"id":2,"at":1},{"id":"ok","at":"no"}]}',
    ]) {
      window.localStorage.setItem(COMMAND_RECENTS_KEY, bad);
      expect(loadRecents("recruiter")).toEqual([]);
    }
    window.localStorage.setItem(
      COMMAND_RECENTS_KEY,
      '{"recruiter":[{"id":"keep","at":1},7]}',
    );
    expect(loadRecents("recruiter")).toEqual([{ id: "keep", at: 1 }]);
  });
});
