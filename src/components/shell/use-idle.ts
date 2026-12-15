"use client";

import { useEffect, useState } from "react";

/** How long without interaction before the environment is considered idle. */
export const IDLE_MS = 5 * 60 * 1000;

// Capture, so scrolling inside any element counts (scroll does not bubble).
const ACTIVITY = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "touchstart",
  "scroll",
] as const;

/**
 * True after `ms` without a pointer, key, wheel, touch or scroll event, and
 * false again at the next one. Activity only records a timestamp: the timer is
 * re-armed once per period rather than once per mouse move.
 */
export function useIdle(ms: number = IDLE_MS, enabled = true): boolean {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let last = Date.now();
    let isIdle = false;
    let timer = 0;

    const arm = (delay: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(check, delay);
    };
    function check() {
      const remaining = ms - (Date.now() - last);
      if (remaining > 0) return arm(remaining);
      isIdle = true;
      setIdle(true);
    }
    const onActivity = () => {
      last = Date.now();
      if (!isIdle) return;
      isIdle = false;
      setIdle(false);
      arm(ms);
    };

    for (const name of ACTIVITY)
      window.addEventListener(name, onActivity, {
        passive: true,
        capture: true,
      });
    arm(ms);
    return () => {
      window.clearTimeout(timer);
      for (const name of ACTIVITY)
        window.removeEventListener(name, onActivity, { capture: true });
    };
  }, [ms, enabled]);

  return enabled && idle;
}
