/** Greetings in view at once; the middle (third) one is the focus. */
export const GREETING_VISIBLE_COUNT = 5;

export interface GreetingFocus {
  index: number;
  distance: number;
  normalizedDistance: number;
  scale: number;
  opacity: number;
  focused: boolean;
}

export function getGreetingPrefixWidths(widths: readonly number[]): number[] {
  const prefixes: number[] = [];
  let total = 0;
  for (const width of widths) {
    prefixes.push(total);
    total += width;
  }
  return prefixes;
}

export function getContinuousOffset(
  offset: number,
  deltaMs: number,
  speedPxPerSecond: number,
  cycleWidth: number,
): number {
  if (!Number.isFinite(cycleWidth) || cycleWidth <= 0) return 0;
  const advance = (Math.max(0, deltaMs) / 1000) * speedPxPerSecond;
  return (((offset + advance) % cycleWidth) + cycleWidth) % cycleWidth;
}

interface GreetingEmphasisAnchor {
  normalizedDistance: number;
  scale: number;
  opacity: number;
}

/**
 * Emphasis curve, keyed by distance from the focus centre in units of the
 * greeting's own half-width. Values are linearly interpolated between anchors so
 * scale and opacity change continuously as the track moves; the first anchor is
 * a plateau (the focused greeting) and the last is the resting floor.
 */
const GREETING_EMPHASIS_CURVE: readonly GreetingEmphasisAnchor[] = [
  { normalizedDistance: 1, scale: 1.12, opacity: 1 },
  { normalizedDistance: 2, scale: 0.94, opacity: 0.72 },
  { normalizedDistance: 4, scale: 0.82, opacity: 0.48 },
  { normalizedDistance: 6, scale: 0.72, opacity: 0.3 },
];

export function sampleGreetingEmphasis(normalizedDistance: number): {
  scale: number;
  opacity: number;
} {
  const curve = GREETING_EMPHASIS_CURVE;
  const first = curve[0];
  const last = curve[curve.length - 1];
  // Unknown or infinite geometry (NaN, +/-Infinity) must never earn emphasis
  // or leak NaN into inline styles: treat it as maximally distant.
  if (!Number.isFinite(normalizedDistance)) {
    return { scale: last.scale, opacity: last.opacity };
  }
  if (!(normalizedDistance > first.normalizedDistance)) {
    return { scale: first.scale, opacity: first.opacity };
  }
  if (normalizedDistance >= last.normalizedDistance) {
    return { scale: last.scale, opacity: last.opacity };
  }

  for (let index = 1; index < curve.length; index += 1) {
    const upper = curve[index];
    if (normalizedDistance > upper.normalizedDistance) continue;
    const lower = curve[index - 1];
    const t =
      (normalizedDistance - lower.normalizedDistance) /
      (upper.normalizedDistance - lower.normalizedDistance);
    return {
      scale: lower.scale + (upper.scale - lower.scale) * t,
      opacity: lower.opacity + (upper.opacity - lower.opacity) * t,
    };
  }
  return { scale: last.scale, opacity: last.opacity };
}

export function getGreetingFocus(
  offset: number,
  viewportWidth: number,
  widths: readonly number[],
  repetitionCount = 3,
): GreetingFocus[] {
  if (
    widths.length === 0 ||
    widths.some((width) => !Number.isFinite(width) || width <= 0)
  ) {
    return [];
  }

  const prefixes = getGreetingPrefixWidths(widths);
  const cycleWidth = widths.reduce((sum, width) => sum + width, 0);
  const focusCenter = offset + viewportWidth / 2;
  const result: GreetingFocus[] = [];

  for (
    let repeatedIndex = 0;
    repeatedIndex < widths.length * repetitionCount;
    repeatedIndex += 1
  ) {
    const index = repeatedIndex % widths.length;
    const width = widths[index];
    const itemCenter =
      Math.floor(repeatedIndex / widths.length) * cycleWidth +
      prefixes[index] +
      width / 2;
    const rawDistance = Math.abs(focusCenter - itemCenter);
    const distance = Math.min(
      rawDistance,
      Math.abs(rawDistance - cycleWidth),
      Math.abs(rawDistance + cycleWidth),
    );
    const normalizedDistance = distance / Math.max(width / 2, 1);
    const focused = normalizedDistance <= 1;

    const emphasis = sampleGreetingEmphasis(normalizedDistance);

    result.push({
      index: repeatedIndex,
      distance,
      normalizedDistance,
      focused,
      scale: emphasis.scale,
      opacity: emphasis.opacity,
    });
  }

  return result;
}

export function getVisibleGreetingCount(
  viewportWidth: number,
  widths: readonly number[],
): number {
  if (
    viewportWidth <= 0 ||
    widths.length === 0 ||
    widths.some((width) => !Number.isFinite(width) || width <= 0)
  ) {
    return 0;
  }

  let visible = 0;
  let used = 0;
  while (used < viewportWidth) {
    used += widths[visible % widths.length];
    visible += 1;
    if (visible > 10000) break;
  }
  return visible;
}
