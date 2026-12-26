/** The most items the dock ever shows, Commands and open windows included. */
export const DOCK_LIMIT = 10;

/** Launchers that may move to the Index's Extensions, first to go first. */
const MOVABLE = ["assistant", "certifications", "lab"];

/** Commands and one open window each keep a slot. */
export function dockExtensionIds<T extends string>(launchers: readonly T[]) {
  const over = launchers.length - (DOCK_LIMIT - 2);
  return (MOVABLE as T[])
    .filter((id) => launchers.includes(id))
    .slice(0, Math.max(0, over));
}
