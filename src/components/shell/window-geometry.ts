/** Pure geometry for floating windows. Coordinates are workspace-relative. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

export const MIN_WINDOW: Size = { width: 320, height: 240 };
export const KEY_STEP = 16;
/** A window released this close to a workspace edge sits flush against it. */
export const SNAP_DISTANCE = 12;
const CASCADE = 28;

const between = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/** Keeps the whole window inside the workspace, respecting the minimum size. */
export function clampRect(rect: Rect, space: Size): Rect {
  const width = between(
    rect.width,
    Math.min(MIN_WINDOW.width, space.width),
    space.width,
  );
  const height = between(
    rect.height,
    Math.min(MIN_WINDOW.height, space.height),
    space.height,
  );
  return {
    width,
    height,
    x: between(rect.x, 0, space.width - width),
    y: between(rect.y, 0, space.height - height),
  };
}

/**
 * Centred and roomy, each further window stepped down and right: most of the
 * width up to a comfortable reading size, and as tall as 16:10 allows without
 * crowding the workspace.
 */
export function defaultRect(space: Size, index: number): Rect {
  const width = Math.min(1280, Math.round(space.width * 0.8));
  const height = Math.max(
    Math.min(Math.round((width * 10) / 16), Math.round(space.height * 0.88)),
    420,
  );
  const size = clampRect({ x: 0, y: 0, width, height }, space);
  return clampRect(
    {
      ...size,
      x: Math.round((space.width - size.width) / 2) + index * CASCADE,
      y: Math.round((space.height - size.height) / 2) + index * CASCADE,
    },
    space,
  );
}

export function moveRect(rect: Rect, dx: number, dy: number, space: Size) {
  return clampRect({ ...rect, x: rect.x + dx, y: rect.y + dy }, space);
}

export type ResizeEdge = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

/** Moves only the selected edges, keeping the opposite sides anchored. */
export function resizeRect(
  rect: Rect,
  dx: number,
  dy: number,
  space: Size,
  edge: ResizeEdge = "se",
): Rect {
  const start = clampRect(rect, space);
  const minWidth = Math.min(MIN_WINDOW.width, space.width);
  const minHeight = Math.min(MIN_WINDOW.height, space.height);
  let left = start.x;
  let right = start.x + start.width;
  let top = start.y;
  let bottom = start.y + start.height;
  if (edge.includes("w")) left = between(left + dx, 0, right - minWidth);
  if (edge.includes("e"))
    right = between(right + dx, left + minWidth, space.width);
  if (edge.includes("n")) top = between(top + dy, 0, bottom - minHeight);
  if (edge.includes("s"))
    bottom = between(bottom + dy, top + minHeight, space.height);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * Pulls a window flush to a workspace edge when it is within `distance` of it,
 * on each axis separately. Applied when a drag is released, never while it is
 * in progress, so the window still follows the pointer.
 */
export function snapToEdges(
  rect: Rect,
  space: Size,
  distance = SNAP_DISTANCE,
): Rect {
  const snap = (start: number, size: number, extent: number) => {
    if (start <= distance) return 0;
    if (extent - (start + size) <= distance) return extent - size;
    return start;
  };
  return {
    ...rect,
    x: snap(rect.x, rect.width, space.width),
    y: snap(rect.y, rect.height, space.height),
  };
}
