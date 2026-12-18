import type { ObservatoryMode } from "@/lib/observatory-mode";

/**
 * Visitor-chosen order of the dock's launchers.
 *
 * - Explorer: kept for the page session only (module memory).
 * - Engineer: persisted in localStorage.
 * - Recruiter: fixed. The dock is never reorderable there.
 *
 * A stored order is used only when it lists exactly the launchers the dock
 * shows now. Anything else (an item was added or removed, the value is not
 * valid, the key is missing) quietly falls back to the default order.
 */
export const DOCK_ORDER_KEY = "observatory.dockOrder";

export const canReorderDock = (mode: ObservatoryMode | null) =>
  mode === "explorer" || mode === "engineer";

const session = new Map<ObservatoryMode, string[]>();

/**
 * Forgets the in-memory orders (Explorer's, and Engineer's when storage was
 * blocked). Reset Observatory calls this; the stored order is cleared with the
 * other visitor keys.
 */
export function forgetDockOrder(): void {
  session.clear();
}

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

export function loadDockOrder(mode: ObservatoryMode | null): string[] | null {
  if (!mode || !canReorderDock(mode)) return null;
  if (mode === "engineer") {
    try {
      const parsed: unknown = JSON.parse(
        window.localStorage.getItem(DOCK_ORDER_KEY) ?? "null",
      );
      if (isIdList(parsed)) return parsed;
    } catch {
      // Fall through to the in-memory copy.
    }
  }
  return session.get(mode) ?? null;
}

export function saveDockOrder(mode: ObservatoryMode, order: string[]) {
  if (!canReorderDock(mode)) return;
  if (mode === "explorer") {
    session.set(mode, order);
    return;
  }
  session.delete(mode);
  try {
    window.localStorage.setItem(DOCK_ORDER_KEY, JSON.stringify(order));
  } catch {
    // Storage can be blocked. The order then lasts until the page closes.
    session.set(mode, order);
  }
}

/** The order to show: the saved one if it matches `defaults`, else `defaults`. */
export function resolveDockOrder(
  defaults: readonly string[],
  saved: readonly string[] | null,
): string[] {
  if (
    !saved ||
    saved.length !== defaults.length ||
    new Set(saved).size !== saved.length ||
    !saved.every((id) => defaults.includes(id))
  ) {
    return [...defaults];
  }
  return [...saved];
}

export function moveDockItem(
  order: readonly string[],
  id: string,
  to: number,
): string[] {
  const from = order.indexOf(id);
  if (from < 0) return [...order];
  const next = order.filter((item) => item !== id);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
  return next;
}
