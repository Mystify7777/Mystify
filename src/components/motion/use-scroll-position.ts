"use client";

import { useEffect, type RefObject } from "react";

/** The nearest ancestor (or self) that actually scrolls. Windows scroll, not the page. */
export function findScroller(element: HTMLElement): HTMLElement | null {
  for (
    let node: HTMLElement | null = element;
    node;
    node = node.parentElement
  ) {
    const { overflowY } = window.getComputedStyle(node);
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight
    )
      return node;
  }
  return null;
}

/**
 * Calls `onScroll` with the element's scroller (null when nothing scrolls) on
 * mount, on scroll and on resize. `onScroll` must be stable.
 */
export function useScrollPosition(
  ref: RefObject<HTMLElement | null>,
  onScroll: (scroller: HTMLElement | null) => void,
  enabled: boolean,
) {
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      onScroll(findScroller(element));
    };
    const queue = () => {
      frame ||= window.requestAnimationFrame(read);
    };
    read();
    // Capture: scroll does not bubble, and the scroller may be an ancestor.
    window.addEventListener("scroll", queue, { passive: true, capture: true });
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(queue);
    observer?.observe(element);
    return () => {
      window.removeEventListener("scroll", queue, { capture: true });
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ref, onScroll, enabled]);
}
