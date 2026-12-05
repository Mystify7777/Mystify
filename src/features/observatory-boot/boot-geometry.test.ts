import { describe, expect, it } from "vitest";
import {
  GREETING_VISIBLE_COUNT,
  getContinuousOffset,
  getGreetingFocus,
  getGreetingPrefixWidths,
  getVisibleGreetingCount,
  sampleGreetingEmphasis,
} from "@/features/observatory-boot/boot-geometry";

describe("greeting marquee geometry", () => {
  it("precomputes stable prefix widths in one pass", () => {
    expect(getGreetingPrefixWidths([10, 20, 30])).toEqual([0, 10, 30]);
  });

  it("wraps the track offset into the measured cycle", () => {
    expect(getContinuousOffset(95, 1000, 10, 100)).toBe(5);
    expect(getContinuousOffset(4, 1000, 10, 0)).toBe(0);
  });

  it("chooses the closest greeting for focus emphasis across repeated cycles", () => {
    const focus = getGreetingFocus(0, 50, [20, 30], 3);
    expect(focus).toHaveLength(6);
    expect(focus.find((item) => item.index === 1)?.focused).toBe(true);
  });

  it("calculates coverage counts for narrow and wide viewports", () => {
    expect(getVisibleGreetingCount(320, [100])).toBe(4);
    expect(getVisibleGreetingCount(1280, [100])).toBe(13);
  });

  it("does not create focus styles before valid geometry exists", () => {
    expect(getGreetingFocus(0, 320, [])).toEqual([]);
    expect(getGreetingFocus(0, 320, [100, 0])).toEqual([]);
  });

  describe("emphasis curve", () => {
    it("holds the focused plateau and the resting floor", () => {
      expect(sampleGreetingEmphasis(0)).toEqual({ scale: 1.12, opacity: 1 });
      expect(sampleGreetingEmphasis(1)).toEqual({ scale: 1.12, opacity: 1 });
      expect(sampleGreetingEmphasis(6)).toEqual({ scale: 0.72, opacity: 0.3 });
      expect(sampleGreetingEmphasis(50)).toEqual({ scale: 0.72, opacity: 0.3 });
    });

    it("treats non-finite input as the resting floor, never as emphasis", () => {
      const floor = { scale: 0.72, opacity: 0.3 };
      expect(sampleGreetingEmphasis(Number.NaN)).toEqual(floor);
      expect(sampleGreetingEmphasis(Number.POSITIVE_INFINITY)).toEqual(floor);
      expect(sampleGreetingEmphasis(Number.NEGATIVE_INFINITY)).toEqual(floor);
    });

    it("clamps negative finite distances to the focused plateau", () => {
      expect(sampleGreetingEmphasis(-3)).toEqual({ scale: 1.12, opacity: 1 });
    });

    it("never returns NaN from getGreetingFocus when position inputs are NaN", () => {
      const focus = getGreetingFocus(Number.NaN, 320, [100, 100], 1);
      for (const item of focus) {
        expect(Number.isNaN(item.scale)).toBe(false);
        expect(Number.isNaN(item.opacity)).toBe(false);
        expect(item.focused).toBe(false);
      }
    });

    it("hits the anchor values exactly", () => {
      expect(sampleGreetingEmphasis(2)).toEqual({ scale: 0.94, opacity: 0.72 });
      expect(sampleGreetingEmphasis(4)).toEqual({ scale: 0.82, opacity: 0.48 });
    });

    it("is monotonic and has no jump larger than a small step", () => {
      let previous = sampleGreetingEmphasis(0);
      for (let d = 0.01; d <= 7; d += 0.01) {
        const current = sampleGreetingEmphasis(d);
        expect(current.scale).toBeLessThanOrEqual(previous.scale + 1e-9);
        expect(current.opacity).toBeLessThanOrEqual(previous.opacity + 1e-9);
        expect(Math.abs(current.scale - previous.scale)).toBeLessThan(0.01);
        expect(Math.abs(current.opacity - previous.opacity)).toBeLessThan(0.02);
        previous = current;
      }
    });

    it("varies continuously for a greeting sliding through the focus point", () => {
      const widths = [100];
      let previous = getGreetingFocus(0, 0, widths, 1)[0];
      for (let offset = 1; offset <= 400; offset += 1) {
        const current = getGreetingFocus(offset, 0, widths, 1)[0];
        expect(Math.abs(current.scale - previous.scale)).toBeLessThan(0.02);
        expect(Math.abs(current.opacity - previous.opacity)).toBeLessThan(0.04);
        previous = current;
      }
    });
  });

  describe("five-greeting composition", () => {
    const clipWidths = [288, 358, 704, 960, 1600];

    it.each(clipWidths)(
      "keeps exactly five slot centres in view at every offset (clip %ipx)",
      (clipWidth) => {
        const slot = clipWidth / GREETING_VISIBLE_COUNT;
        const widths = Array.from({ length: 9 }, () => slot);
        const cycle = slot * widths.length;

        for (let offset = 0.37; offset < cycle; offset += 3.11) {
          const inView = getGreetingFocus(offset, clipWidth, widths, 3).filter(
            (item) => {
              const centre = (item.index + 0.5) * slot;
              return centre > offset && centre < offset + clipWidth;
            },
          );
          expect(inView).toHaveLength(GREETING_VISIBLE_COUNT);
        }
      },
    );

    it.each(clipWidths)(
      "focuses exactly the middle of the five at every offset (clip %ipx)",
      (clipWidth) => {
        const slot = clipWidth / GREETING_VISIBLE_COUNT;
        const widths = Array.from({ length: 9 }, () => slot);
        const cycle = slot * widths.length;

        for (let offset = 0.37; offset < cycle; offset += 3.11) {
          const items = getGreetingFocus(offset, clipWidth, widths, 3);
          // Repeated copies of one greeting share emphasis so the seam is
          // invisible; compare logical greetings, not rendered copies.
          const focusedGreetings = new Set(
            items
              .filter((item) => item.focused)
              .map((item) => item.index % widths.length),
          );
          expect(focusedGreetings.size).toBe(1);

          const inView = items
            .filter((item) => {
              const centre = (item.index + 0.5) * slot;
              return centre > offset && centre < offset + clipWidth;
            })
            .sort((a, b) => a.index - b.index);
          expect(inView[2].index % widths.length).toBe(
            [...focusedGreetings][0],
          );
        }
      },
    );
  });
});
