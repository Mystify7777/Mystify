import { animate } from "framer-motion";
import type { Tempo } from "./motion-presets";

/** A box measured relative to its scrolling host, so a moved window is fine. */
export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function boxWithin(element: Element, host: Element): Box {
  const inner = element.getBoundingClientRect();
  const outer = host.getBoundingClientRect();
  return {
    top: inner.top - outer.top,
    left: inner.left - outer.left,
    width: inner.width,
    height: inner.height,
  };
}

/** The clip that leaves only `box` of `element` visible. */
function clipTo(element: Element, host: Element, box: Box): string {
  const own = boxWithin(element, host);
  const top = Math.max(0, box.top - own.top);
  const left = Math.max(0, box.left - own.left);
  const right = Math.max(0, own.left + own.width - box.left - box.width);
  const bottom = Math.max(0, own.top + own.height - box.top - box.height);
  return `inset(${top}px ${right}px ${bottom}px ${left}px round 12px)`;
}

const OPEN = "inset(0px 0px 0px 0px round 12px)";

/**
 * Grows `element` out of `box` ("open"), or folds it back ("close"). It clips
 * and never scales, so text is not distorted and layout does not move.
 */
export async function unfold(
  element: HTMLElement,
  host: Element,
  box: Box,
  direction: "open" | "close",
  tempo: Tempo,
): Promise<void> {
  const small = clipTo(element, host, box);
  const open = direction === "open";
  await animate(
    element,
    {
      clipPath: open ? [small, OPEN] : [OPEN, small],
      opacity: open ? [0.4, 1] : [1, 0.2],
    },
    { duration: tempo.duration, ease: tempo.ease },
  );
  // A lingering clip would cut off focus rings and popovers.
  // The library writes its final values a frame after finishing, so clear
  // them after that: a lingering clip would cut off focus rings.
  if (open)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => (element.style.clipPath = "")),
    );
}
