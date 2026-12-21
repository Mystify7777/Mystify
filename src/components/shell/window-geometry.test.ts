import { describe, expect, it } from "vitest";
import {
  clampRect,
  defaultRect,
  MIN_WINDOW,
  moveRect,
  resizeRect,
  snapRegionAtPoint,
  snapRegionRect,
  snapToEdges,
} from "@/components/shell/window-geometry";

const space = { width: 1000, height: 600 };

describe("window geometry", () => {
  it("never moves a window off the workspace", () => {
    const rect = { x: 100, y: 100, width: 400, height: 300 };
    expect(moveRect(rect, -999, -999, space)).toMatchObject({ x: 0, y: 0 });
    expect(moveRect(rect, 9999, 9999, space)).toMatchObject({
      x: 600,
      y: 300,
    });
  });

  it("stops resizing at the minimum and at the workspace edge", () => {
    const rect = { x: 100, y: 100, width: 400, height: 300 };
    expect(resizeRect(rect, -999, -999, space)).toMatchObject(MIN_WINDOW);
    expect(resizeRect(rect, 9999, 9999, space)).toMatchObject({
      width: 900,
      height: 500,
    });
  });

  it("fits a window larger than a small workspace", () => {
    const tiny = { width: 300, height: 200 };
    const rect = clampRect({ x: 50, y: 50, width: 900, height: 500 }, tiny);
    expect(rect).toEqual({ x: 0, y: 0, ...tiny });
  });

  it.each([
    ["n", 100, 120, 400, 280],
    ["ne", 100, 120, 430, 280],
    ["e", 100, 100, 430, 300],
    ["se", 100, 100, 430, 320],
    ["s", 100, 100, 400, 320],
    ["sw", 130, 100, 370, 320],
    ["w", 130, 100, 370, 300],
    ["nw", 130, 120, 370, 280],
  ] as const)(
    "resizes the %s handle while anchoring the opposite edges",
    (edge, x, y, width, height) => {
      expect(
        resizeRect(
          { x: 100, y: 100, width: 400, height: 300 },
          30,
          20,
          space,
          edge,
        ),
      ).toEqual({ x, y, width, height });
    },
  );

  it("clamps the north-west corner at both workspace edges and minimum dimensions", () => {
    const rect = { x: 100, y: 100, width: 400, height: 300 };
    expect(resizeRect(rect, -999, -999, space, "nw")).toEqual({
      x: 0,
      y: 0,
      width: 500,
      height: 400,
    });
    expect(resizeRect(rect, 999, 999, space, "nw")).toEqual({
      x: 180,
      y: 160,
      ...MIN_WINDOW,
    });
    const tiny = { width: 200, height: 150 };
    expect(resizeRect(rect, 999, 999, tiny, "nw")).toEqual({
      x: 0,
      y: 0,
      ...tiny,
    });
  });

  it("cascades default positions and keeps them in bounds", () => {
    const first = defaultRect(space, 0);
    const second = defaultRect(space, 1);
    expect(second.x).toBeGreaterThan(first.x);
    expect(
      defaultRect(space, 40).x + defaultRect(space, 40).width,
    ).toBeLessThanOrEqual(space.width);
  });
});

describe("edge snap", () => {
  const rect = { x: 100, y: 100, width: 400, height: 300 };

  it("pulls a window flush to an edge it was released near", () => {
    expect(snapToEdges({ ...rect, x: 8, y: 5 }, space)).toMatchObject({
      x: 0,
      y: 0,
    });
    // 600 - 594 - 300 = 6px from the bottom; 1000 - 590 - 400 = 10px from the right.
    expect(snapToEdges({ ...rect, x: 590, y: 294 }, space)).toMatchObject({
      x: 600,
      y: 300,
    });
  });

  it("snaps each axis independently", () => {
    expect(snapToEdges({ ...rect, x: 5, y: 150 }, space)).toMatchObject({
      x: 0,
      y: 150,
    });
  });

  it("leaves a window clear of every edge where it is", () => {
    expect(snapToEdges(rect, space)).toEqual(rect);
  });

  it("only snaps within the distance, exactly at its limit", () => {
    expect(snapToEdges({ ...rect, x: 12 }, space).x).toBe(0);
    expect(snapToEdges({ ...rect, x: 13 }, space).x).toBe(13);
  });

  it("keeps a window the size of the workspace at the origin", () => {
    expect(snapToEdges({ x: 0, y: 0, ...space }, space)).toEqual({
      x: 0,
      y: 0,
      ...space,
    });
  });
});

describe("window tiling", () => {
  const odd = { width: 1001, height: 601 };
  it.each([
    ["left", 0, 0, 500, 601],
    ["right", 500, 0, 501, 601],
    ["top-left", 0, 0, 500, 300],
    ["top-right", 500, 0, 501, 300],
    ["bottom-left", 0, 300, 500, 301],
    ["bottom-right", 500, 300, 501, 301],
  ] as const)(
    "tiles the %s without gaps on an odd viewport",
    (region, x, y, width, height) => {
      expect(snapRegionRect(region, odd)).toEqual({ x, y, width, height });
    },
  );
  it.each([
    [1, 300, "left"],
    [999, 300, "right"],
    [5, 5, "top-left"],
    [980, 6, "top-right"],
    [5, 590, "bottom-left"],
    [995, 590, "bottom-right"],
    [500, 5, null],
    [-1, 100, null],
    [500, 300, null],
  ] as const)("chooses a tile at pointer (%i,%i)", (x, y, expected) => {
    expect(snapRegionAtPoint(x, y, space)).toBe(expected);
  });
  it("refuses a tile that would be smaller than the window minimum", () => {
    expect(snapRegionRect("top-left", { width: 1000, height: 400 })).toBeNull();
    expect(snapRegionRect("left", { width: 1000, height: 400 })).not.toBeNull();
  });
});
