export const OBSERVATORY_BOOT_STAGES = [
  "INITIALIZING",
  "MORPHING",
  "TRACING",
  "GREETING",
  "COMPLETE",
] as const;

export type ObservatoryBootStage = (typeof OBSERVATORY_BOOT_STAGES)[number];

export const OBSERVATORY_BOOT_STAGE_DURATIONS: Record<
  ObservatoryBootStage,
  number
> = {
  INITIALIZING: 300,
  MORPHING: 800,
  TRACING: 1500,
  GREETING: 1100,
  COMPLETE: 0,
};

const REDUCED_MOTION_STAGE_DURATION_MS = 180;

export const INTRO_SEEN_KEY = "mystify-observatory:intro-seen";
export const RECRUITER_INTRO_SEEN_KEY =
  "mystify-observatory:recruiter-intro-seen";
/** Raise this only when returning visitors need to see an intro again. */
export const INTRO_VERSION = "1";

type IntroStorage = Pick<Storage, "getItem" | "setItem">;

// Storage is best-effort: if it is unavailable the intro simply plays again.
export function hasSeenIntro(key: string, storage?: IntroStorage): boolean {
  try {
    return (storage ?? window.localStorage).getItem(key) === INTRO_VERSION;
  } catch {
    return false;
  }
}

export function markIntroSeen(key: string, storage?: IntroStorage): void {
  try {
    (storage ?? window.localStorage).setItem(key, INTRO_VERSION);
  } catch {
    // Nothing to do; the visitor can still continue.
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
