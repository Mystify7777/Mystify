export const OBSERVATORY_BOOT_STAGES = [
  "INITIALIZING",
  "MORPHING",
  "TRACING",
  "GREETING",
  "COMPLETE",
] as const;

export type ObservatoryBootStage = (typeof OBSERVATORY_BOOT_STAGES)[number];

/** The intro runs about 4.8 seconds in full motion. */
export const OBSERVATORY_BOOT_STAGE_DURATIONS: Record<
  ObservatoryBootStage,
  number
> = {
  INITIALIZING: 400,
  MORPHING: 1000,
  TRACING: 1900,
  GREETING: 1500,
  COMPLETE: 0,
};

const REDUCED_MOTION_STAGE_DURATION_MS = 180;

export const INTRO_SEEN_KEY = "mystify-observatory:intro-seen";
export const RECRUITER_INTRO_SEEN_KEY =
  "mystify-observatory:recruiter-intro-seen";
export const EXPLORER_INTRO_SEEN_KEY =
  "mystify-observatory:explorer-intro-seen";
export const ENGINEER_INTRO_SEEN_KEY =
  "mystify-observatory:engineer-intro-seen";

/** The flag for each mode's own entrance. Each plays once, then is skipped. */
export const MODE_INTRO_KEYS = {
  recruiter: RECRUITER_INTRO_SEEN_KEY,
  explorer: EXPLORER_INTRO_SEEN_KEY,
  engineer: ENGINEER_INTRO_SEEN_KEY,
} as const;

/**
 * Each sequence has its own version. Raise one only when returning visitors
 * should see that sequence again; the other is untouched. Both start at "1",
 * the value already stored for visitors who have seen them.
 */
export const OBSERVATORY_INTRO_VERSION = "1";
export const RECRUITER_INTRO_VERSION = "1";
export const EXPLORER_INTRO_VERSION = "1";
export const ENGINEER_INTRO_VERSION = "1";

const INTRO_VERSIONS: Record<string, string> = {
  [INTRO_SEEN_KEY]: OBSERVATORY_INTRO_VERSION,
  [RECRUITER_INTRO_SEEN_KEY]: RECRUITER_INTRO_VERSION,
  [EXPLORER_INTRO_SEEN_KEY]: EXPLORER_INTRO_VERSION,
  [ENGINEER_INTRO_SEEN_KEY]: ENGINEER_INTRO_VERSION,
};

type IntroStorage = Pick<Storage, "getItem" | "setItem">;

// Storage is best-effort: if it is unavailable the intro simply plays again.
export function hasSeenIntro(
  key: string,
  storage?: IntroStorage,
  version = INTRO_VERSIONS[key],
): boolean {
  try {
    return (storage ?? window.localStorage).getItem(key) === version;
  } catch {
    return false;
  }
}

export function markIntroSeen(key: string, storage?: IntroStorage): void {
  try {
    (storage ?? window.localStorage).setItem(key, INTRO_VERSIONS[key]);
  } catch {
    // Nothing to do; the visitor can still continue.
  }
}

export function clearIntroSeen(
  key: string,
  storage?: Pick<Storage, "removeItem">,
): void {
  try {
    (storage ?? window.localStorage).removeItem(key);
  } catch {
    // Nothing to do; the intro just keeps being skipped.
  }
}

export function getNextObservatoryBootStage(
  stage: ObservatoryBootStage,
): ObservatoryBootStage {
  const index = OBSERVATORY_BOOT_STAGES.indexOf(stage);

  if (index === -1 || index === OBSERVATORY_BOOT_STAGES.length - 1) {
    return "COMPLETE";
  }

  return OBSERVATORY_BOOT_STAGES[index + 1];
}

export function getObservatoryBootDuration(
  stage: ObservatoryBootStage,
  reducedMotion: boolean,
): number {
  if (stage === "COMPLETE") return 0;

  return reducedMotion
    ? REDUCED_MOTION_STAGE_DURATION_MS
    : OBSERVATORY_BOOT_STAGE_DURATIONS[stage];
}

export function scheduleObservatoryBootTransition(
  callback: () => void,
  delayMs: number,
): () => void {
  const timer = globalThis.setTimeout(callback, delayMs);

  return () => globalThis.clearTimeout(timer);
}
