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

/** Grows from the bottom-right corner; the top-left corner stays put. */
export function resizeRect(rect: Rect, dw: number, dh: number, space: Size) {
  return clampRect(
    {
      ...rect,
      width: Math.min(rect.width + dw, space.width - rect.x),
      height: Math.min(rect.height + dh, space.height - rect.y),
    },
    space,
  );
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
