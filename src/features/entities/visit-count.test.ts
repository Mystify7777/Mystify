import { describe, expect, it } from "vitest";
import { currentVisit } from "./visit-count";

const store = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
};

describe("currentVisit", () => {
  it("counts once per session and once more for a new session", () => {
    const local = store();
    const first = store();
    expect(currentVisit(local, first)).toBe(1);
    expect(currentVisit(local, first)).toBe(1);
    expect(currentVisit(local, store())).toBe(2);
  });

  it("falls back to 1 when storage throws", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => undefined,
    };
    expect(currentVisit(broken, broken)).toBe(1);
  });
});
