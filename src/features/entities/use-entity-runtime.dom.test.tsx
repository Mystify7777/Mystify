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

const INTERVENING: EntityDefinition[] = [
  {
    ...DEFINITIONS[0],
    triggers: [
      {
        id: "t",
        priority: 1,
        chance: 1,
        intervenes: true,
        test: (s) => s.type === "x",
      },
    ],
    intervention: {
      durationMs: [2000, 2000],
      tailMs: 400,
      message: "the system has boundaries.",
    },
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
    expect(result.current.snapshot).toMatchObject({
      active: null,
      intervention: null,
      lingering: null,
    });
  });

  it("clears the suppression tail and lingering effect on a mode change", () => {
    const { result } = renderHook(() => useEntityRuntime(INTERVENING));
    act(() => void result.current.report("x"));
    expect(result.current.snapshot.intervention?.entityVisible).toBe(true);
    // Past departure (2000ms) but inside the 400ms tail.
    act(() => void vi.advanceTimersByTime(2100));
    expect(result.current.snapshot.active).toBeNull();
    expect(result.current.snapshot.intervention?.entityVisible).toBe(false);
    expect(result.current.snapshot.lingering).not.toBeNull();
    act(() => useObservatoryStore.setState({ mode: "engineer" }));
    expect(result.current.snapshot).toMatchObject({
      active: null,
      intervention: null,
      lingering: null,
    });
  });
});
