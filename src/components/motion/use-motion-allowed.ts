"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(QUERY);
  media?.addEventListener?.("change", onChange);
  // The in-app toggle writes <html data-motion>.
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-motion"],
  });
  return () => {
    media?.removeEventListener?.("change", onChange);
    observer.disconnect();
  };
}

/** Where the preference cannot be read, stay still. */
export function motionAllowed(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  if (document.documentElement.dataset.motion === "reduced") return false;
  return window.matchMedia(QUERY).matches !== true;
}

/**
 * For motion driven from JavaScript, which the reduced-motion CSS cannot
 * reach. Read-only: useMotionPreference stays the one writer.
 */
export function useMotionAllowed(): boolean {
  return useSyncExternalStore(subscribe, motionAllowed, () => false);
}
