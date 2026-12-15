"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * Below this width the filters stack above the results instead of sitting
 * beside them: the 17rem filter column, the gap and one readable card need
 * roughly this much room.
 */
export const STACK_BELOW = 720;

/**
 * The element's width in pixels, kept current as it is resized, or null when
 * it cannot be measured (before the first layout, or where there is none).
 *
 * Explorer is shown in a window the visitor can resize, so its layout has to
 * follow the window's width. Viewport breakpoints cannot: a 1280px viewport
 * can hold a 400px window.
 */
export function useElementWidth(
  ref: RefObject<HTMLElement | null>,
): number | null {
  const [width, setWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      const next = element.clientWidth;
      setWidth(next > 0 ? next : null);
    };
    measure();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [ref]);

  return width;
}
