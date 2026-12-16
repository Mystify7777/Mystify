import { effectiveMode } from "@/components/shell/apps/registry";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export type ProfileSectionId =
  | "node"
  | "progression"
  | "journey"
  | "principles"
  | "direction"
  | "contributions"
  | "recognition"
  | "links";

export type ProfileLens = "identity" | "progression" | "node";

export interface ProfileDepth {
  /** Eyebrow naming the lens. Naming is allowed to vary by mode. */
  readonly label: string;
  readonly lens: ProfileLens;
  /** Raw registry IDs and provenance tags. Engineer only. */
  readonly anatomy: boolean;
  /** How many working lessons to show; null shows all. */
  readonly lessonLimit: number | null;
  /** Sections in reading order. The order is the lens. */
  readonly sections: readonly ProfileSectionId[];
}

/**
 * The only place that decides what each mode shows of the Profile. Modes
 * change order, depth and naming; they never change the underlying identity
 * data (Schema Law 02). With no mode selected the most bounded one applies.
 */
export const PROFILE_DEPTH: Readonly<Record<ObservatoryMode, ProfileDepth>> = {
  recruiter: {
    label: "Profile",
    lens: "identity",
    anatomy: false,
    lessonLimit: 3,
    sections: [
      "principles",
      "direction",
      "journey",
      "contributions",
      "recognition",
      "links",
    ],
  },
  explorer: {
    label: "Profile",
    lens: "progression",
    anatomy: false,
    lessonLimit: null,
    // Resume order: who (header), why a fit, then how capable.
    sections: [
      "principles",
      "contributions",
      "recognition",
      "progression",
      "journey",
      "direction",
      "links",
    ],
  },
  engineer: {
    label: "Profile node",
    lens: "node",
    anatomy: true,
    lessonLimit: null,
    sections: [
      "node",
      "principles",
      "progression",
      "direction",
      "contributions",
      "recognition",
      "links",
    ],
  },
};

export function profileDepthFor(mode: ObservatoryMode | null): ProfileDepth {
  return PROFILE_DEPTH[effectiveMode(mode)];
}
