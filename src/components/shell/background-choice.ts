"use client";

import { useSyncExternalStore } from "react";
import { BACKGROUNDS, type Environment } from "./context-menu-model";

// Kept for this tab only: closing it returns to each screen's default.
const KEY = "observatory.background";
const listeners = new Set<() => void>();
// Used only when session storage is blocked.
const memory: Partial<Record<Environment, string>> = {};

function read(): Partial<Record<Environment, string>> {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

// A saved choice that is no longer in the list falls back to the default.
function chosen(environment: Environment): string | null {
  const url = read()[environment];
  return url && BACKGROUNDS[environment].includes(url) ? url : null;
}

export function setBackground(environment: Environment, url: string) {
  try {
    window.sessionStorage.setItem(
      KEY,
      JSON.stringify({ ...read(), [environment]: url }),
    );
  } catch {
    // Storage can be blocked; this still lasts until the next reload.
    memory[environment] = url;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The visitor's chosen background for this screen, or null for the default. */
export function useChosenBackground(environment: Environment): string | null {
  return useSyncExternalStore(
    subscribe,
    () => chosen(environment) ?? memory[environment] ?? null,
    () => null,
  );
}
