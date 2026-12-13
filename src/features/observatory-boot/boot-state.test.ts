import { afterEach, describe, expect, it, vi } from "vitest";
import {
  INTRO_SEEN_KEY,
  RECRUITER_INTRO_SEEN_KEY,
  MODE_INTRO_KEYS,
  clearIntroSeen,
  OBSERVATORY_BOOT_STAGES,
  getNextObservatoryBootStage,
  getObservatoryBootDuration,
  hasSeenIntro,
  markIntroSeen,
  scheduleObservatoryBootTransition,
} from "@/features/observatory-boot/boot-state";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

describe("Observatory boot state", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("runs for about six to seven seconds in full motion, and briefly with reduced motion", () => {
    const stages = OBSERVATORY_BOOT_STAGES.filter((s) => s !== "COMPLETE");
    const total = (reduced: boolean) =>
      stages.reduce(
        (sum, stage) => sum + getObservatoryBootDuration(stage, reduced),
        0,
      );

    expect(total(false)).toBeGreaterThanOrEqual(6000);
    expect(total(false)).toBeLessThanOrEqual(7000);
    expect(total(true)).toBeLessThan(1500);
  });

  it("progresses through every locked boot stage in order and keeps completion terminal", () => {
    expect(OBSERVATORY_BOOT_STAGES).toEqual([
      "INITIALIZING",
      "MORPHING",
      "TRACING",
      "GREETING",
      "COMPLETE",
    ]);

    let stage: (typeof OBSERVATORY_BOOT_STAGES)[number] =
      OBSERVATORY_BOOT_STAGES[0];
    const progression: (typeof OBSERVATORY_BOOT_STAGES)[number][] = [stage];

    while (stage !== "COMPLETE") {
      stage = getNextObservatoryBootStage(stage);
      progression.push(stage);
    }

    expect(progression).toEqual([...OBSERVATORY_BOOT_STAGES]);
    expect(getNextObservatoryBootStage("COMPLETE")).toBe("COMPLETE");
  });

  it("reduces each boot-stage duration without removing stages", () => {
    for (const stage of OBSERVATORY_BOOT_STAGES.slice(0, -1)) {
      expect(getObservatoryBootDuration(stage, true)).toBeGreaterThan(0);
      expect(getObservatoryBootDuration(stage, true)).toBeLessThan(
        getObservatoryBootDuration(stage, false),
      );
    }
  });

  it("cleans up scheduled transitions", () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const cancel = scheduleObservatoryBootTransition(callback, 500);
    cancel();
    vi.advanceTimersByTime(500);

    expect(callback).not.toHaveBeenCalled();
  });

  it("runs a scheduled transition once when not cancelled", () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    scheduleObservatoryBootTransition(callback, 500);
    vi.advanceTimersByTime(500);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("remembers that the intro has been seen", () => {
    const storage = createStorage();

    expect(hasSeenIntro(INTRO_SEEN_KEY, storage)).toBe(false);
    markIntroSeen(INTRO_SEEN_KEY, storage);
    expect(hasSeenIntro(INTRO_SEEN_KEY, storage)).toBe(true);
  });

  it("versions the two intros independently", () => {
    const storage = createStorage();
    markIntroSeen(INTRO_SEEN_KEY, storage);
    markIntroSeen(RECRUITER_INTRO_SEEN_KEY, storage);

    // Bumping one version replays only that sequence.
    expect(hasSeenIntro(INTRO_SEEN_KEY, storage, "2")).toBe(false);
    expect(hasSeenIntro(RECRUITER_INTRO_SEEN_KEY, storage)).toBe(true);
    expect(hasSeenIntro(RECRUITER_INTRO_SEEN_KEY, storage, "2")).toBe(false);
    expect(hasSeenIntro(INTRO_SEEN_KEY, storage)).toBe(true);
  });

  it("keeps honouring flags that earlier visits already stored", () => {
    const storage = createStorage();
    storage.setItem(INTRO_SEEN_KEY, "1");
    storage.setItem(RECRUITER_INTRO_SEEN_KEY, "1");

    expect(hasSeenIntro(INTRO_SEEN_KEY, storage)).toBe(true);
    expect(hasSeenIntro(RECRUITER_INTRO_SEEN_KEY, storage)).toBe(true);
  });

  it("clears a seen flag", () => {
    const store = new Map([[INTRO_SEEN_KEY, "1"]]);
    clearIntroSeen(INTRO_SEEN_KEY, { removeItem: (k) => void store.delete(k) });

    expect(store.has(INTRO_SEEN_KEY)).toBe(false);
  });

  it("keeps one independent flag per mode entrance", () => {
    const storage = createStorage();
    const keys = Object.values(MODE_INTRO_KEYS);
    expect(new Set([...keys, INTRO_SEEN_KEY]).size).toBe(4);

    markIntroSeen(MODE_INTRO_KEYS.explorer, storage);

    expect(hasSeenIntro(MODE_INTRO_KEYS.explorer, storage)).toBe(true);
    expect(hasSeenIntro(MODE_INTRO_KEYS.engineer, storage)).toBe(false);
    expect(hasSeenIntro(MODE_INTRO_KEYS.recruiter, storage)).toBe(false);
    expect(hasSeenIntro(INTRO_SEEN_KEY, storage)).toBe(false);
  });

  it("safely handles storage failures", () => {
    const fail = () => {
      throw new Error("storage disabled");
    };
    const storage = { getItem: fail, setItem: fail };

    expect(hasSeenIntro(INTRO_SEEN_KEY, storage)).toBe(false);
    expect(() => markIntroSeen(INTRO_SEEN_KEY, storage)).not.toThrow();
  });
});
