export const VISIT_COUNT_KEY = "mystify-observatory:visits";
export const VISIT_COUNTED_SESSION_KEY = "mystify-observatory:visit-counted";
const VISIT_KEY = VISIT_COUNT_KEY;
const SESSION_KEY = VISIT_COUNTED_SESSION_KEY;

/**
 * The visit number for this browser session, 1-based. Counts once per tab
 * session. This is the only longer-lived entity state: the brief ties
 * appearance caps to visit number. Falls back to 1 when storage is blocked. Needs sessionStorage to count
 * a new visit; without it the stored count is returned unchanged.
 */
export function currentVisit(
  local: Pick<Storage, "getItem" | "setItem"> | undefined = safe(
    () => window.localStorage,
  ),
  session: Pick<Storage, "getItem" | "setItem"> | undefined = safe(
    () => window.sessionStorage,
  ),
): number {
  try {
    const stored = Number(local?.getItem(VISIT_KEY));
    const previous = Number.isInteger(stored) && stored > 0 ? stored : 0;
    // Without session storage a visit cannot be told apart from a reload, so
    // report the stored count instead of incrementing on every call.
    if (!session || session.getItem(SESSION_KEY)) return Math.max(1, previous);
    const next = previous + 1;
    local?.setItem(VISIT_KEY, String(next));
    session?.setItem(SESSION_KEY, "1");
    return next;
  } catch {
    return 1;
  }
}

function safe<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch {
    return undefined;
  }
}
