import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/lib/rate-limit";

describe("createRateLimiter", () => {
  it("allows up to max requests per key within a window", () => {
    const limiter = createRateLimiter({ max: 3, windowMs: 1000 });

    expect(limiter.check("a", 0)).toEqual({ allowed: true });
    expect(limiter.check("a", 1)).toEqual({ allowed: true });
    expect(limiter.check("a", 2)).toEqual({ allowed: true });
    expect(limiter.check("a", 3)).toEqual({
      allowed: false,
      retryAfterSeconds: 1,
    });
  });

  it("reports how long until the window resets", () => {
    const limiter = createRateLimiter({ max: 1, windowMs: 60_000 });
    limiter.check("a", 0);

    expect(limiter.check("a", 10_000)).toEqual({
      allowed: false,
      retryAfterSeconds: 50,
    });
  });

  it("allows again once the window has passed", () => {
    const limiter = createRateLimiter({ max: 1, windowMs: 1000 });
    limiter.check("a", 0);

    expect(limiter.check("a", 999).allowed).toBe(false);
    expect(limiter.check("a", 1000).allowed).toBe(true);
  });

  it("tracks keys independently", () => {
    const limiter = createRateLimiter({ max: 1, windowMs: 1000 });
    limiter.check("a", 0);

    expect(limiter.check("a", 1).allowed).toBe(false);
    expect(limiter.check("b", 1).allowed).toBe(true);
  });

  it("keeps memory bounded by evicting old keys", () => {
    const limiter = createRateLimiter({ max: 1, windowMs: 10_000, maxKeys: 3 });

    for (let index = 0; index < 20; index += 1) {
      limiter.check(`ip-${index}`, index);
    }

    expect(limiter.size).toBeLessThanOrEqual(3);
  });
});
