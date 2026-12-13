// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionLog } from "@/components/shell/session-log";
import { useObservatoryStore } from "@/state/use-observatory-store";
import { useEntityRuntime } from "./use-entity-runtime";
import type { EntityDefinition } from "./types";

const DEFINITIONS: EntityDefinition[] = [
  {
    entity: { id: "knight", name: "Knight", type: "KNIGHT" },
    availability: {
      recruiter: "easter-egg",
      explorer: "organic",
      engineer: "organic",
    },
    visibleMs: [1000, 1000],
    triggers: [
      {
        id: "t",
        priority: 1,
        chance: 1,
        intervenes: false,
        test: (s) => s.type === "x",
      },
    ],
  },
];

describe("useEntityRuntime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSessionLog.setState({ entries: [] });
    useObservatoryStore.setState({ mode: "explorer" });
  });
  afterEach(() => vi.useRealTimers());

  it("announces through the session log and departs on its timer", () => {
    const { result } = renderHook(() => useEntityRuntime(DEFINITIONS));
    act(() => void result.current.report("x"));
    expect(result.current.snapshot.active?.entity.id).toBe("knight");
    expect(useSessionLog.getState().entries).toHaveLength(1);
    act(() => void vi.advanceTimersByTime(1100));
    expect(result.current.snapshot.active).toBeNull();
  });

  it("removes the entity when the mode changes to Recruiter", () => {
    const { result } = renderHook(() => useEntityRuntime(DEFINITIONS));
    act(() => void result.current.report("x"));
    act(() => useObservatoryStore.setState({ mode: "recruiter" }));
    expect(result.current.snapshot.active).toBeNull();
  });
});
