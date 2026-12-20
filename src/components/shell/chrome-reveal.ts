import {
  EDGE_PX,
  HIDE_DELAY_MS,
  HOLD_MARGIN_PX,
  REVEAL_DELAY_MS,
} from "@/components/shell/chrome-visibility";

export type Edge = "top" | "bottom";
const EDGES: readonly Edge[] = ["top", "bottom"];

/** Which screen edge a pointer height is at, if either. Pure. */
export function edgeAt(
  y: number,
  viewportHeight: number,
  zone = EDGE_PX,
): Edge | null {
  if (y < zone) return "top";
  if (y > viewportHeight - zone) return "bottom";
  return null;
}

const zoneSelector = (edge: Edge) => `[data-chrome-zone="${edge}"]`;

function zoneOf(target: EventTarget | null): Edge | null {
  if (!(target instanceof Element)) return null;
  for (const edge of EDGES) if (target.closest(zoneSelector(edge))) return edge;
  return null;
}

// Keyboard focus keeps the chrome; the focus a mouse click leaves behind must
// not, or the dock would stay up after being clicked.
function keyboardFocused(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  try {
    return target.matches(":focus-visible");
  } catch {
    return false;
  }
}

/**
 * Whether the pointer is still over the revealed chrome, or close enough to it
 * to be on its way back. Measured from the real elements, so it holds at any
 * size and with a dock of any width.
 */
function holds(edge: Edge, y: number): boolean {
  // An element that is not displayed (the log strip on a short screen) has an
  // empty box at 0,0; counting it would hold the zone from the very top.
  const boxes = [...document.querySelectorAll(zoneSelector(edge))]
    .map((element) => element.getBoundingClientRect())
    .filter((box) => box.height > 0);
  if (boxes.length === 0) return false;
  return edge === "top"
    ? y <= Math.max(...boxes.map((box) => box.bottom)) + HOLD_MARGIN_PX
    : y >= Math.min(...boxes.map((box) => box.top)) - HOLD_MARGIN_PX;
}

/**
 * Makes the chrome step out of the way and brings it back on an edge.
 *
 * While running, <html> carries `data-chrome="auto"` (windows take the whole
 * screen) and `data-chrome-top` / `data-chrome-bottom` set to `shown` or
 * `hidden`. CSS does the sliding; nothing here re-renders anything, and the
 * windows never move as the chrome comes and goes, because it is revealed over
 * them. Returns the function that puts everything back.
 *
 * The chrome comes back when the pointer rests at the top or bottom edge for a
 * moment, or when keyboard focus lands in it, and goes again a moment after the
 * pointer leaves it. It never comes while a button is held, so dragging or
 * resizing a window to an edge does not throw it up over the work.
 */
export function startChromeReveal(): () => void {
  const root = document.documentElement;
  const shown: Record<Edge, boolean> = { top: false, bottom: false };
  const timers: Record<Edge, { show?: number; hide?: number }> = {
    top: {},
    bottom: {},
  };

  const set = (edge: Edge, value: boolean) => {
    shown[edge] = value;
    root.dataset[edge === "top" ? "chromeTop" : "chromeBottom"] = value
      ? "shown"
      : "hidden";
  };
  const cancel = (edge: Edge, which: "show" | "hide") => {
    window.clearTimeout(timers[edge][which]);
    timers[edge][which] = undefined;
  };
  const reveal = (edge: Edge, delay: number) => {
    cancel(edge, "hide");
    if (shown[edge] || timers[edge].show !== undefined) return;
    if (delay <= 0) return set(edge, true);
    timers[edge].show = window.setTimeout(() => {
      timers[edge].show = undefined;
      set(edge, true);
    }, delay);
  };
  const conceal = (edge: Edge) => {
    cancel(edge, "show");
    if (!shown[edge] || timers[edge].hide !== undefined) return;
    timers[edge].hide = window.setTimeout(() => {
      timers[edge].hide = undefined;
      set(edge, false);
    }, HIDE_DELAY_MS);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.buttons !== 0) return;
    const at = edgeAt(event.clientY, window.innerHeight);
    for (const edge of EDGES) {
      if (at === edge) reveal(edge, REVEAL_DELAY_MS);
      else if (shown[edge] && holds(edge, event.clientY)) cancel(edge, "hide");
      else conceal(edge);
    }
  };
  const onLeave = () => EDGES.forEach(conceal);
  const onFocusIn = (event: FocusEvent) => {
    const edge = zoneOf(event.target);
    if (edge && keyboardFocused(event.target)) reveal(edge, 0);
  };
  const onFocusOut = (event: FocusEvent) => {
    const edge = zoneOf(event.target);
    if (edge && zoneOf(event.relatedTarget) !== edge) conceal(edge);
  };

  root.dataset.chrome = "auto";
  // Start with it showing and let it settle away, so opening a window from
  // the dock does not snatch the dock from under the pointer.
  for (const edge of EDGES) {
    set(edge, true);
    conceal(edge);
  }
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  root.addEventListener("mouseleave", onLeave);
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);

  return () => {
    window.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("mouseleave", onLeave);
    document.removeEventListener("focusin", onFocusIn);
    document.removeEventListener("focusout", onFocusOut);
    for (const edge of EDGES) {
      cancel(edge, "show");
      cancel(edge, "hide");
    }
    delete root.dataset.chrome;
    delete root.dataset.chromeTop;
    delete root.dataset.chromeBottom;
  };
}
