import { effectiveMode } from "@/components/shell/apps/registry";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export interface CertificationsDepth {
  /** Eyebrow naming the lens. Naming is allowed to vary by mode. */
  readonly label: string;
  /** Group credentials by kind (otherwise one list, verified first). */
  readonly grouped: boolean;
  /** Show when, where it was written and related projects. */
  readonly history: boolean;
  /** Show ids, the verification reference and provenance tags. Engineer only. */
  readonly anatomy: boolean;
}

/**
 * The only place that decides what each mode shows of the Credentials App. Modes
 * change grouping, depth and naming; they never change the credential data.
 * With no mode selected the most bounded one applies.
 */
export const CERTIFICATIONS_DEPTH: Readonly<
  Record<ObservatoryMode, CertificationsDepth>
> = {
  recruiter: {
    label: "Credentials",
    grouped: false,
    history: false,
    anatomy: false,
  },
  explorer: {
    label: "Record",
    grouped: true,
    history: true,
    anatomy: false,
  },
  engineer: {
    label: "Credential nodes",
    grouped: true,
    history: true,
    anatomy: true,
  },
};

export function certificationsDepthFor(
  mode: ObservatoryMode | null,
): CertificationsDepth {
  return CERTIFICATIONS_DEPTH[effectiveMode(mode)];
}
