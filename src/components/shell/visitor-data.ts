import { CONSENT_KEY, OPT_OUT } from "@/features/insights/measurement";
import { useChaos } from "@/components/shell/chaos";
import {
  BACKGROUND_STORAGE_KEY,
  forgetBackgroundChoices,
} from "@/components/shell/background-choice";
import {
  COMMAND_RECENTS_KEY,
  resetRecentsMemory,
} from "@/components/shell/command-recents";
import {
  CHROME_STORAGE_KEY,
  forgetChromePreference,
} from "@/components/shell/chrome-visibility";
import { DOCK_ORDER_KEY, forgetDockOrder } from "@/components/shell/dock-order";
import {
  clearDiscovery,
  DISCOVERY_KEY,
} from "@/features/observatory-index/discovery";
import { SIMULATED_DELETION_KEY } from "@/features/terminal/simulated-deletion";
import { MOTION_STORAGE_KEY } from "@/components/shell/motion-preference";
import { useSessionLog } from "@/components/shell/session-log";
import {
  VISIT_COUNT_KEY,
  VISIT_COUNTED_SESSION_KEY,
} from "@/features/entities/visit-count";
import {
  INTRO_SEEN_KEY,
  MODE_INTRO_KEYS,
} from "@/features/observatory-boot/boot-state";
import { QUICK_ACCESS_STORAGE_KEY } from "@/features/recruiter/quick-access";
import {
  MODE_STORAGE_KEY,
  useObservatoryStore,
} from "@/state/use-observatory-store";

/**
 * Everything this site remembers about the visitor, in one place.
 *
 * "Reset Observatory" clears exactly this list and nothing else. It is
 * explicit on purpose: it never sweeps a key prefix, so application
 * configuration and other data on the origin cannot be caught by accident.
 *
 * Adding visitor state? Add its key here, with what it remembers. A test
 * scans the source for Observatory-style keys and fails until they are listed
 * here (to be reset) or in `KEPT_STORAGE_KEYS` (to be left alone, with a
 * reason).
 */
export interface OwnedKey {
  key: string;
  area: "local" | "session";
  /** What forgetting it changes for the visitor, in plain words. */
  remembers: string;
  /**
   * False for bookkeeping the visitor would not recognise as "something the
   * site remembers". It is still cleared; it is just not itemised.
   */
  listed?: boolean;
}

const INTROS_REMEMBERED =
  "which opening animations and entrances you have already seen";

export const VISITOR_STORAGE_KEYS: readonly OwnedKey[] = [
  {
    key: CONSENT_KEY,
    area: "local",
    remembers: "your random browser ID (an analytics opt-out stays in place)",
  },
  {
    key: MODE_STORAGE_KEY,
    area: "local",
    remembers: "the perspective you chose last time",
  },
  {
    key: MOTION_STORAGE_KEY,
    area: "local",
    remembers: "your reduced-motion choice",
  },
  {
    key: CHROME_STORAGE_KEY,
    area: "local",
    remembers: "whether the status bar and dock hide to give windows room",
  },
  {
    key: DOCK_ORDER_KEY,
    area: "local",
    remembers: "how you arranged the dock's icons",
  },
  {
    key: DISCOVERY_KEY,
    area: "local",
    remembers: "what you opened from the Observatory Index",
  },
  {
    key: COMMAND_RECENTS_KEY,
    area: "local",
    remembers: "the commands you ran recently in the command palette",
  },
  {
    key: QUICK_ACCESS_STORAGE_KEY,
    area: "local",
    remembers: "that you dismissed the Recruiter Quick Access panel",
  },
  {
    key: INTRO_SEEN_KEY,
    area: "local",
    remembers: INTROS_REMEMBERED,
  },
  ...Object.values(MODE_INTRO_KEYS).map((key) => ({
    key,
    area: "local" as const,
    remembers: INTROS_REMEMBERED,
  })),
  {
    key: VISIT_COUNT_KEY,
    area: "local",
    remembers: "how many visits you have made",
  },
  {
    key: BACKGROUND_STORAGE_KEY,
    area: "session",
    remembers:
      "the background you picked for a screen (until you close the tab)",
  },
  {
    // The Terminal easter egg's "deleted" screen. Reset Observatory forgets
    // it with everything else; "regret-reset" lowers only this one flag.
    key: SIMULATED_DELETION_KEY,
    area: "local",
    remembers: "the simulated deletion screen",
    listed: false,
  },
  {
    key: VISIT_COUNTED_SESSION_KEY,
    area: "session",
    remembers: "that this tab's visit has already been counted",
    listed: false,
  },
];

/**
 * Observatory-style keys that are deliberately NOT reset, each with the
 * reason. Empty today: every key the code writes is visitor-owned. If a key
 * turns out to be application configuration rather than a visitor's choice,
 * it goes here instead, so the decision is written down.
 */
export const KEPT_STORAGE_KEYS: readonly { key: string; reason: string }[] = [];

/**
 * What the visitor is told will be forgotten, from the same list that is
 * cleared, so the promise and the action cannot drift apart.
 */
export function describeVisitorData(): string[] {
  const lines = VISITOR_STORAGE_KEYS.filter(
    (entry) => entry.listed !== false,
  ).map((entry) => entry.remembers);
  return [...new Set(lines)];
}

type KeyStorage = Pick<Storage, "removeItem">;

export interface ClearReport {
  /** Keys that were asked to be removed and no longer hold anything. */
  cleared: string[];
  /** Keys whose storage refused (blocked, quota, sandboxed). */
  failed: string[];
}

function storageFor(area: "local" | "session"): KeyStorage | undefined {
  try {
    return area === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    // Reading the property itself can throw when storage is blocked.
    return undefined;
  }
}

/**
 * Removes the listed keys, and only those. Best effort per key: one blocked
 * storage area never stops the others from being cleared.
 */
export function clearVisitorStorage(
  storages: Partial<Record<"local" | "session", KeyStorage | undefined>> = {
    local: storageFor("local"),
    session: storageFor("session"),
  },
): ClearReport {
  const report: ClearReport = { cleared: [], failed: [] };
  for (const { key, area } of VISITOR_STORAGE_KEYS) {
    try {
      const storage = storages[area];
      if (!storage) throw new Error("storage unavailable");
      if (
        key === CONSENT_KEY &&
        "getItem" in storage &&
        (storage as Storage).getItem(key) === OPT_OUT
      )
        continue;
      storage.removeItem(key);
      report.cleared.push(key);
    } catch {
      report.failed.push(key);
    }
  }
  return report;
}

/**
 * Puts the in-memory stores back to how a new visitor finds them. The
 * registered commands are application configuration, not visitor state, so
 * they stay.
 */
export function resetVisitorMemory(): void {
  useObservatoryStore.getState().resetVisitorState();
  useSessionLog.getState().clear();
  useChaos.setState({ off: [], panelOpen: false });
  // Module memory, invisible to a storage scan: Explorer's dock order lives
  // only here, and Engineer's falls back to it when storage is blocked.
  forgetDockOrder();
  clearDiscovery();
  // The auto-hide choice and every window's claim on the whole screen.
  forgetChromePreference();
  // Recent commands keep a copy in module memory too, which read() falls back
  // to once the stored key is gone, so it is forgotten explicitly.
  resetRecentsMemory();
  // Chosen backgrounds: a stored copy plus a fallback and subscribers here.
  forgetBackgroundChoices();
}
