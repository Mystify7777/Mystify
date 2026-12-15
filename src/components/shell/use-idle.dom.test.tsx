// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDLE_MS, useIdle } from "./use-idle";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const touch = (type = "pointermove") =>
  act(() => void window.dispatchEvent(new Event(type)));

describe("useIdle", () => {
  it("is idle only after the full period with no interaction", () => {
    const { result } = renderHook(() => useIdle());

    advance(IDLE_MS - 1);
    expect(result.current).toBe(false);
    advance(2);
    expect(result.current).toBe(true);
    expect(IDLE_MS).toBe(5 * 60 * 1000);
  });

  it("is postponed by activity, not merely reset to zero at the last timer", () => {
    const { result } = renderHook(() => useIdle(1000));

    advance(900);
    touch("keydown");
    advance(900); // 1800ms in, but only 900ms since the key press
    expect(result.current).toBe(false);
    advance(200);
    expect(result.current).toBe(true);
  });

  it("returns to active at the next interaction and starts counting again", () => {
    const { result } = renderHook(() => useIdle(1000));
    advance(1000);
    expect(result.current).toBe(true);

    touch("pointerdown");
    expect(result.current).toBe(false);
    advance(999);
    expect(result.current).toBe(false);
    advance(2);
    expect(result.current).toBe(true);
  });

  it.each(["pointermove", "pointerdown", "keydown", "wheel", "touchstart"])(
    "counts %s as activity",
    (type) => {
      const { result } = renderHook(() => useIdle(1000));
      advance(900);
      touch(type);
      advance(900);

      expect(result.current).toBe(false);
    },
  );

  it("counts scrolling inside an element as activity", () => {
    const { result } = renderHook(() => useIdle(1000));
    const inner = document.createElement("div");
    document.body.append(inner);
    advance(900);

    act(() => void inner.dispatchEvent(new Event("scroll")));
    advance(900);

    expect(result.current).toBe(false);
    inner.remove();
  });

  it("does nothing at all when switched off", () => {
    const add = vi.spyOn(window, "addEventListener");
    const { result } = renderHook(() => useIdle(1000, false));

    advance(5000);

    expect(result.current).toBe(false);
    expect(add).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    add.mockRestore();
  });

  it("stops listening and counting when it goes away", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useIdle(1000));

    unmount();

    expect(remove.mock.calls.map(([name]) => name)).toEqual(
      expect.arrayContaining(["pointermove", "keydown", "scroll"]),
    );
    expect(vi.getTimerCount()).toBe(0);
    remove.mockRestore();
  });
});
