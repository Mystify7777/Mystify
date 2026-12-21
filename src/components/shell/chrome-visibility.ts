"use client";

import { useSyncExternalStore } from "react";
import { useChaosOff } from "@/components/shell/chaos";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * Whether the status bar, dock and log strip ("the chrome") step out of the
 * way so windows can use the whole screen.
 *
 * Two things ask for it: the visitor's standing choice (auto-hide), and a
 * window being maximized. Either one only counts while a window is showing,
 * because an empty desktop has no space to give back and needs the dock to
 * launch anything. A device that cannot hover never hides the chrome: with no
 * pointer to touch an edge with, there would be no way to bring it back.
 *
 * This file is state and rules. Bringing the chrome back on an edge is
 * `chrome-reveal.ts`; the sliding itself is CSS (`globals.css`).
 */

export type ChromePreference = "pinned" | "autohide";

export const CHROME_STORAGE_KEY = "observatory.chrome";

/** A pointer this close to the top or bottom edge asks for the chrome. */
export const EDGE_PX = 6;
/** How long the pointer rests at an edge before the chrome comes back. */
export const REVEAL_DELAY_MS = 180;
/** How long the pointer is away from the chrome before it goes again. */
export const HIDE_DELAY_MS = 450;
/** How far past the revealed chrome the pointer may drift and still hold it. */
export const HOLD_MARGIN_PX = 16;

const POINTER_QUERY = "(any-hover: hover) and (any-pointer: fine)";
const WIDE_QUERY = "(min-width: 768px)";

let preference: ChromePreference | null = null;
const filling = new Set<string>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readPreference(): ChromePreference {
  if (preference === null) {
    try {
      preference =
        window.localStorage.getItem(CHROME_STORAGE_KEY) === "autohide"
          ? "autohide"
          : "pinned";
    } catch {
      // Storage can be blocked; the choice still holds for this visit.
      preference = "pinned";
    }
  }
  return preference;
}

export function setChromePreference(next: ChromePreference): void {
  preference = next;
  try {
    window.localStorage.setItem(CHROME_STORAGE_KEY, next);
  } catch {
    // As above.
  }
  emit();
}

export function toggleChromePreference(): void {
  setChromePreference(readPreference() === "autohide" ? "pinned" : "autohide");
}

/** A maximized window asks for the whole screen while it is showing. */
export function setWindowFilling(id: string, on: boolean): void {
  if (on === filling.has(id)) return;
  if (on) filling.add(id);
  else filling.delete(id);
  emit();
}

/**
 * Forgets the choice and every window's claim. The stored key is cleared with
 * the other visitor keys; this is the copy kept in module memory.
 */
export function forgetChromePreference(): void {
  preference = null;
  filling.clear();
  emit();
}

export function useChromePreference(): ChromePreference {
  return useSyncExternalStore(subscribe, readPreference, () => "pinned");
}

function subscribeMedia(onChange: () => void) {
  const queries = [POINTER_QUERY, WIDE_QUERY].map((query) =>
    window.matchMedia?.(query),
  );
  for (const query of queries) query?.addEventListener?.("change", onChange);
  return () => {
    for (const query of queries)
      query?.removeEventListener?.("change", onChange);
  };
}

/** Any mouse or trackpad (not only a primary one) and room for floating windows. */
export function useCanAutoHide(): boolean {
  return useSyncExternalStore(
    subscribeMedia,
    () =>
      Boolean(
        window.matchMedia?.(POINTER_QUERY).matches &&
        window.matchMedia?.(WIDE_QUERY).matches,
      ),
    () => false,
  );
}

export interface ChromeInput {
  preference: ChromePreference;
  /** Windows that have asked for the whole screen. */
  filling: number;
  /** A window is on screen, not minimized or suspended. */
  windowShown: boolean;
  /** A pointer can bring the chrome back. */
  eligible: boolean;
}

/** The one rule for whether the chrome is out of the way. */
export function chromeAutoHides({
  preference: chosen,
  filling: count,
  windowShown,
  eligible,
}: ChromeInput): boolean {
  return eligible && windowShown && (chosen === "autohide" || count > 0);
}

const fillingCount = () => filling.size;

export function useChromeAutoHides(): boolean {
  const chosen = useChromePreference();
  const count = useSyncExternalStore(subscribe, fillingCount, () => 0);
  const eligible = useCanAutoHide();
  const windowsHidden = useChaosOff("windows");
  const windowShown = useObservatoryStore((state) =>
    state.windows.some(
      (item) => item.isOpen && !item.isMinimized && !item.isSuspended,
    ),
  );
  return chromeAutoHides({
    preference: chosen,
    filling: count,
    windowShown: windowShown && !windowsHidden,
    eligible,
  });
}
