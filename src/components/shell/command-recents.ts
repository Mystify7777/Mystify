import {
  RECENT_LIMIT,
  type RecentEntry,
} from "@/components/shell/command-palette-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

/**
 * The palette's Recent area, kept per mode in this browser only. Only command
 * IDs and a timestamp are stored; the commands themselves come from the live
 * registry, so a stored ID whose command is gone simply does not appear.
 */
export const COMMAND_RECENTS_KEY = "observatory.commandRecents";

type Stored = Partial<Record<ObservatoryMode, RecentEntry[]>>;

const MODES: readonly ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

// Kept when storage is blocked, so Recent still works until the page closes.
let memory: Stored = {};

const isEntry = (value: unknown): value is RecentEntry =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as RecentEntry).id === "string" &&
  Number.isFinite((value as RecentEntry).at);

function read(): Stored {
  try {
    const raw = window.localStorage.getItem(COMMAND_RECENTS_KEY);
    if (raw === null) return memory;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return {};
    }
    const result: Stored = {};
    for (const mode of MODES) {
      const list = (parsed as Record<string, unknown>)[mode];
      if (Array.isArray(list)) {
        result[mode] = list.filter(isEntry).slice(0, RECENT_LIMIT);
      }
    }
    return result;
  } catch {
    return memory;
  }
}

function write(next: Stored) {
  memory = next;
  try {
    window.localStorage.setItem(COMMAND_RECENTS_KEY, JSON.stringify(next));
  } catch {
    // Blocked or full: the in-memory copy above still serves this page.
  }
}

export function loadRecents(mode: ObservatoryMode): RecentEntry[] {
  return read()[mode] ?? [];
}

/** Moves `id` to the front of this mode's list, and returns that list. */
export function recordRecent(
  mode: ObservatoryMode,
  id: string,
  at: number,
): RecentEntry[] {
  const all = read();
  const next = [
    { id, at },
    ...(all[mode] ?? []).filter((entry) => entry.id !== id),
  ].slice(0, RECENT_LIMIT);
  write({ ...all, [mode]: next });
  return next;
}

export function clearRecents(mode: ObservatoryMode): RecentEntry[] {
  write({ ...read(), [mode]: [] });
  return [];
}

/** Forget the in-memory copy (used by tests, and by Reset Observatory). */
export function resetRecentsMemory() {
  memory = {};
}
