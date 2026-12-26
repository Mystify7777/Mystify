"use client";

import { useEffect, useState, type RefObject } from "react";
import { useIsDesktop } from "@/components/shell/window-manager";

/** The space-y-3 gap between the header row and the block that fills. */
const GAP_PX = 12;

/**
 * The height, in px, that lets a block fill the rest of its window: the
 * window's content area, less its padding and the row above the block.
 * `region` is the scroll container the block lives in; its parent is the
 * window's content area.
 *
 * Returns null, and the caller keeps its own default, wherever the window has
 * no height of its own to fill: the small-screen sheet is as tall as its
 * content, so measuring it would chase its own tail. Also null before layout,
 * and under test, where nothing has a size.
 */
export function useFillHeight(
  region: RefObject<HTMLElement | null>,
  above: RefObject<HTMLElement | null>,
  { min, enabled }: { min: number; enabled: boolean },
): number | null {
  const desktop = useIsDesktop();
  const [height, setHeight] = useState<number | null>(null);
  const active = enabled && desktop;

  useEffect(() => {
    const area = region.current?.parentElement;
    if (!active || !area) {
      setHeight(null);
      return;
    }
    const measure = () => {
      // A minimized window is hidden and measures 0: keep the last size.
      if (area.clientHeight === 0) return;
      const style = window.getComputedStyle(area);
      const padding =
        (parseFloat(style.paddingTop) || 0) +
        (parseFloat(style.paddingBottom) || 0);
      const rest = area.clientHeight - padding - GAP_PX;
      const row = above.current?.offsetHeight ?? 0;
      setHeight(Math.max(min, Math.floor(rest - row)));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(area);
    if (above.current) watch.observe(above.current);
    return () => watch.disconnect();
  }, [active, min, region, above]);

  return active ? height : null;
}
