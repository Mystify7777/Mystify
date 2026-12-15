/**
 * The dock's arc: a shallow parabola, highest at the centre. The lit top edge
 * and every icon use the same function, so the icons stay on the curve.
 */
export const ARC_RISE = 4;

/**
 * How far to lift something centred at `x`, in px, for a dock `span` px wide.
 * 0 at either end, `ARC_RISE` at the centre, and 0 outside the dock.
 */
export function arcRise(x: number, span: number): number {
  if (!(span > 0)) return 0;
  const u = (2 * x) / span - 1;
  if (u <= -1 || u >= 1) return 0;
  return ARC_RISE * (1 - u * u);
}

const FRAMES = 20;
const MIN_FRAMES = 10;
const FREEZE_BELOW_FPS = 45;
// Recover only well above the freeze line, so the arc does not flicker
// between the two modes right at the threshold.
const RECOVER_ABOVE_FPS = 52;

/**
 * Watches frame times while the dock is being dragged. Under sustained slow
 * frames (average below 45 FPS) it reports "frozen" and the dock stops
 * updating the arc until the drop. `reset()` starts a fresh drag.
 */
export function createFrameGuard() {
  let last: number | null = null;
  const deltas: number[] = [];
  let frozen = false;

  return {
    /** Feed one animation-frame timestamp (ms). Returns the current mode. */
    sample(now: number): "live" | "frozen" {
      if (last !== null && now > last) {
        deltas.push(now - last);
        if (deltas.length > FRAMES) deltas.shift();
      }
      last = now;
      if (deltas.length >= MIN_FRAMES) {
        // The median, so one long frame (a GC pause, a tab switch) is not
        // mistaken for a slow dock.
        const sorted = [...deltas].sort((x, y) => x - y);
        const median = sorted[Math.floor(sorted.length / 2)] ?? 16.7;
        const fps = 1000 / median;
        if (!frozen && fps < FREEZE_BELOW_FPS) frozen = true;
        else if (frozen && fps > RECOVER_ABOVE_FPS) frozen = false;
      }
      return frozen ? "frozen" : "live";
    },
    reset() {
      last = null;
      deltas.length = 0;
      frozen = false;
    },
  };
}
