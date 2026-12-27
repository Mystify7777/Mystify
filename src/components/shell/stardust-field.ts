import type { ObservatoryMode } from "@/lib/observatory-mode";

/** How each perspective feels the dust. Recruiter is the calmest. */
export const FIELDS = {
  recruiter: {
    count: [55, 22],
    pace: 0.7,
    alpha: 0.55,
    twinkling: 0.15,
    straight: false,
    shootingStars: false,
  },
  engineer: {
    count: [65, 26],
    pace: 0.85,
    alpha: 0.7,
    twinkling: 0.1,
    straight: true,
    shootingStars: true,
  },
  explorer: {
    count: [90, 35],
    pace: 1,
    alpha: 0.85,
    twinkling: 0.3,
    straight: false,
    shootingStars: true,
  },
} as const satisfies Record<ObservatoryMode, object>;

/** Pixels per second for the far, middle and near layers. */
const SPEEDS = [4, 7, 12] as const;
const RADII = [0.7, 1.1, 1.7] as const;

export interface Star {
  /** Position as a fraction of the field, so it survives a resize. */
  x: number;
  y: number;
  /** Pixels per second. */
  vx: number;
  vy: number;
  radius: number;
  /** 0 is far, 1 is near: how far the pointer shifts it. */
  depth: number;
  alpha: number;
  /** Radians per second; 0 for a steady star. */
  twinkle: number;
  phase: number;
}

/** A small seeded generator: the same sky on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createStars(mode: ObservatoryMode, narrow: boolean): Star[] {
  const field = FIELDS[mode];
  const random = seeded(7777);
  return Array.from({ length: field.count[narrow ? 1 : 0] }, (_, index) => {
    const layer = index % 3;
    // Mostly rising. Engineer moves as one; the others wander.
    const angle = field.straight
      ? -Math.PI / 8
      : -Math.PI / 2 + (random() - 0.5) * 1.6;
    const speed = SPEEDS[layer] * field.pace;
    return {
      x: random(),
      y: random(),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: RADII[layer] * (0.8 + random() * 0.4),
      depth: layer / 2,
      alpha: field.alpha * (0.55 + random() * 0.45),
      twinkle: random() < field.twinkling ? 1.5 + random() * 2 : 0,
      phase: random() * Math.PI * 2,
    };
  });
}

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** Where a star is, and how bright, after `seconds` of visible time. */
export function starAt(
  star: Star,
  seconds: number,
  width: number,
  height: number,
) {
  return {
    x: wrap(star.x * width + star.vx * seconds, width),
    y: wrap(star.y * height + star.vy * seconds, height),
    alpha: star.twinkle
      ? star.alpha *
        (0.65 + 0.35 * Math.sin(star.phase + star.twinkle * seconds))
      : star.alpha,
  };
}

/** Seconds until the next shooting star: soon the first time, then rarely. */
export function shootingDelay(first: boolean, random = Math.random) {
  return first ? 8 + random() * 4 : 25 + random() * 15;
}
