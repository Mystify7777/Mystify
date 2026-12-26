import type { ObservatoryMode } from "@/lib/observatory-mode";

/**
 * One tempo per perspective, so the three feel related but not alike:
 * Recruiter calm, Explorer floaty, Engineer snappy and mechanical.
 * The CSS half of the same language is in motion.css.
 */
export interface Tempo {
  /** Seconds, as Framer Motion takes them. */
  readonly duration: number;
  readonly ease: [number, number, number, number];
}

export const TEMPO: Readonly<Record<ObservatoryMode, Tempo>> = {
  recruiter: { duration: 0.32, ease: [0, 0, 0.2, 1] },
  explorer: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  engineer: { duration: 0.2, ease: [0.4, 0, 0.2, 1] },
};
