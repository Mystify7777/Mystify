import {
  INTRO_SEEN_KEY,
  MODE_INTRO_KEYS,
  clearIntroSeen,
} from "@/features/observatory-boot/boot-state";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export const REPOSITORY_URL = "https://github.com/Mystify7777/Mystify";
export const NEW_ISSUE_URL = `${REPOSITORY_URL}/issues/new`;

export type Environment = ObservatoryMode | "gateway";

/**
 * The shell file behind each screen. "View source" opens it on GitHub.
 * The gateway is the mode picker shown before a mode is chosen.
 */
const SOURCE_FILE: Record<Environment, string> = {
  gateway: "src/components/modes/mode-selector.tsx",
  recruiter: "src/features/recruiter/quick-access.tsx",
  explorer: "src/features/explorer/explorer-desktop.tsx",
  engineer: "src/features/engineer/engineer-desktop.tsx",
};

export function viewSourceUrl(environment: Environment): string {
  return `${REPOSITORY_URL}/blob/master/${SOURCE_FILE[environment]}`;
}

/**
 * Backgrounds each screen can switch between. The first entry is the one
 * `globals.css` already uses, so it must stay first. To add more, put the
 * image in `public/images/backgrounds/` and list it here.
 */
export const BACKGROUNDS: Record<Environment, readonly string[]> = {
  gateway: [
    "/images/backgrounds/gateway.webp",
    "/images/backgrounds/gateway-02-threshold-at-dusk.webp",
    "/images/backgrounds/gateway-03-storm-on-the-glass.webp",
  ],
  recruiter: [
    "/images/backgrounds/recruiter.webp",
    "/images/backgrounds/recruiter-02-dawn-terrace.webp",
    "/images/backgrounds/recruiter-04-orrery-hall.webp",
  ],
  explorer: [
    "/images/backgrounds/explorer.webp",
    "/images/backgrounds/explorer-02-aurora-overlook.webp",
    "/images/backgrounds/explorer-04-nebula-vista.webp",
  ],
  engineer: [
    "/images/backgrounds/engineer.webp",
    "/images/backgrounds/engineer-02-machine-hall.webp",
    "/images/backgrounds/engineer-04-signal-ridge.webp",
  ],
};

/**
 * A different background from the current one, picked at random. Null when
 * there is nothing else to switch to.
 */
export function pickBackground(
  options: readonly string[],
  current: string | null,
  random: () => number = Math.random,
): string | null {
  const others = options.filter((url) => url !== (current ?? options[0]));
  if (others.length === 0) return null;
  return others[
    Math.min(others.length - 1, Math.floor(random() * others.length))
  ];
}

type Removable = Pick<Storage, "removeItem">;

/** Makes every intro play again on the next visit. Nothing else is touched. */
export function resetAnimations(storage?: Removable): void {
  clearIntroSeen(INTRO_SEEN_KEY, storage);
  for (const key of Object.values(MODE_INTRO_KEYS)) {
    clearIntroSeen(key, storage);
  }
}

const OWN_KEY = /^(observatory|mystify-observatory)/;

function clearOwnKeys(storage: Storage | undefined) {
  if (!storage) return;
  for (let i = storage.length - 1; i >= 0; i--) {
    const key = storage.key(i);
    if (key && OWN_KEY.test(key)) storage.removeItem(key);
  }
}

/**
 * Forgets everything this site has saved in the browser: the chosen mode,
 * intro progress, visit count, dock order and the rest. Other sites' keys
 * are left alone. The caller reloads afterwards.
 */
export function hardReset(local?: Storage, session?: Storage): void {
  const read = (get: () => Storage) => {
    try {
      return get();
    } catch {
      return undefined;
    }
  };
  try {
    clearOwnKeys(local ?? read(() => window.localStorage));
    clearOwnKeys(session ?? read(() => window.sessionStorage));
  } catch {
    // Storage can be blocked; the reload still gives a fresh page.
  }
}
