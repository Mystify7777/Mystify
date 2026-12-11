import type { Level } from "./model";

/** Where the visitor is: one project at one rung of the ladder. */
export interface Place {
  projectId: string;
  level: Level;
}

export interface Navigation {
  place: Place;
  /** Places left behind by jumps, oldest first, so a jump can be undone. */
  trail: Place[];
}

export const TRAIL_LIMIT = 20;

export const start = (
  projectId: string,
  level: Level = "Structure",
): Navigation => ({
  place: { projectId, level },
  trail: [],
});

const same = (a: Place, b: Place) =>
  a.projectId === b.projectId && a.level === b.level;

/**
 * Move somewhere. A jump (another version, a pattern link, the project picker)
 * is recorded so `back` can return; moving along the ladder is not, because
 * the ladder is always one click from any rung.
 */
export function go(
  nav: Navigation,
  to: Partial<Place>,
  { record }: { record: boolean },
): Navigation {
  const place = { ...nav.place, ...to };
  if (same(place, nav.place)) return nav;
  return {
    place,
    trail: record ? [...nav.trail, nav.place].slice(-TRAIL_LIMIT) : nav.trail,
  };
}

export function back(nav: Navigation): Navigation {
  const previous = nav.trail[nav.trail.length - 1];
  return previous ? { place: previous, trail: nav.trail.slice(0, -1) } : nav;
}
