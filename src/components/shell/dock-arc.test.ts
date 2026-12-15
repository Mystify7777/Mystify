import { describe, expect, it } from "vitest";
import {
  ARC_RISE,
  arcRise,
  createFrameGuard,
} from "@/components/shell/dock-arc";

describe("arcRise", () => {
  it("peaks at the centre and is flat at the ends", () => {
    expect(arcRise(300, 600)).toBe(ARC_RISE);
    expect(arcRise(0, 600)).toBe(0);
    expect(arcRise(600, 600)).toBe(0);
  });

  it("is symmetric and falls away from the centre", () => {
    expect(arcRise(200, 600)).toBeCloseTo(arcRise(400, 600));
    expect(arcRise(300, 600)).toBeGreaterThan(arcRise(200, 600));
    expect(arcRise(200, 600)).toBeGreaterThan(arcRise(50, 600));
  });

  it("never rises more than the maximum, or at all outside the dock", () => {
    for (let x = -50; x <= 650; x += 10) {
      const rise = arcRise(x, 600);
      expect(rise).toBeGreaterThanOrEqual(0);
      expect(rise).toBeLessThanOrEqual(ARC_RISE);
    }
    expect(arcRise(-20, 600)).toBe(0);
    expect(arcRise(700, 600)).toBe(0);
  });

  it("is flat for an empty or invalid dock", () => {
    expect(arcRise(10, 0)).toBe(0);
    expect(arcRise(10, Number.NaN)).toBe(0);
  });
});

describe("createFrameGuard", () => {
  const run = (
    guard: ReturnType<typeof createFrameGuard>,
    ms: number,
    n: number,
    from = 0,
  ) => {
    let result: "live" | "frozen" = "live";
    for (let i = 0; i < n; i += 1) result = guard.sample(from + i * ms);
    return result;
  };

  it("stays live at 60 FPS", () => {
    expect(run(createFrameGuard(), 16.7, 40)).toBe("live");
  });

  it("freezes after sustained frames slower than 45 FPS", () => {
    expect(run(createFrameGuard(), 33, 40)).toBe("frozen");
  });

  it("does not freeze on a few slow frames at the start", () => {
    const guard = createFrameGuard();
    expect(run(guard, 100, 5)).toBe("live");
  });

  it("ignores a single hitch among fast frames", () => {
    const guard = createFrameGuard();
    run(guard, 16.7, 30);
    expect(guard.sample(30 * 16.7 + 120)).toBe("live");
  });

  it("recovers only once frames are clearly fast again", () => {
    const guard = createFrameGuard();
    run(guard, 33, 30);
    // 48 FPS: above the freeze line but not clearly recovered.
    expect(run(guard, 20.8, 40, 2000)).toBe("frozen");
    expect(run(guard, 16.7, 40, 4000)).toBe("live");
  });

  it("starts clean after a reset", () => {
    const guard = createFrameGuard();
    run(guard, 33, 40);
    guard.reset();
    expect(guard.sample(10_000)).toBe("live");
  });
});
