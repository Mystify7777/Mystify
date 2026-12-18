"use client";

import { useSyncExternalStore } from "react";
import { BACKGROUNDS, type Environment } from "./context-menu-model";

// Kept for this tab only: closing it returns to each screen's default.
export const BACKGROUND_STORAGE_KEY = "observatory.background";
const KEY = BACKGROUND_STORAGE_KEY;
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

/**
 * Forgets every background the visitor picked: the in-memory fallback here,
 * and screens already showing a choice are told to go back to their default.
 * The stored copy is cleared with the other visitor keys (Reset Observatory).
 */
export function forgetBackgroundChoices(): void {
  for (const environment of Object.keys(memory) as Environment[]) {
    delete memory[environment];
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
