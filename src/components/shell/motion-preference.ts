"use client";

import { useEffect, useState } from "react";

export const MOTION_STORAGE_KEY = "observatory.motion";
const STORAGE_KEY = MOTION_STORAGE_KEY;
const QUERY = "(prefers-reduced-motion: reduce)";
// Every copy of the hook listens, so a toggle anywhere updates the rest.
const CHANGE_EVENT = "observatory:motion-change";

/** Stops CSS animations and transitions when the visitor asks for it here. */
export const REDUCED_MOTION_CSS =
  "html[data-motion=reduced] *,html[data-motion=reduced] *::before,html[data-motion=reduced] *::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}";

/**
 * Motion preference. The system setting always wins; otherwise the visitor's
 * choice is kept in this browser and applied as `data-motion` on <html>.
 */
export function useMotionPreference() {
  const [chosen, setChosen] = useState(false);
  const [system, setSystem] = useState(false);

  useEffect(() => {
    const readChosen = () => {
      try {
        setChosen(window.localStorage.getItem(STORAGE_KEY) === "reduced");
      } catch {
        // Storage can be unavailable; the toggle still works for this visit.
      }
    };
    readChosen();
    window.addEventListener(CHANGE_EVENT, readChosen);
    const media = window.matchMedia?.(QUERY);
    const read = () => setSystem(media?.matches ?? false);
    read();
    media?.addEventListener?.("change", read);
    return () => {
      window.removeEventListener(CHANGE_EVENT, readChosen);
      media?.removeEventListener?.("change", read);
    };
  }, []);

  const reduced = chosen || system;

  useEffect(() => {
    if (reduced) document.documentElement.dataset.motion = "reduced";
    else delete document.documentElement.dataset.motion;
  }, [reduced]);

  const toggle = () => {
    if (system) return;
    const next = !chosen;
    setChosen(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "reduced" : "full");
    } catch {
      // As above.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return { reduced, system, toggle };
}
