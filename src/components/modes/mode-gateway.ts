import type { ObservatoryMode } from "@/lib/observatory-mode";

export type { ObservatoryMode };

export const MODE_ORDER: readonly ObservatoryMode[] = [
  "recruiter",
  "explorer",
  "engineer",
];

/**
 * Left to right on the gateway, as in the locked wireframe: Recruiter, the
 * recommended path, sits in the centre. MODE_ORDER stays the canonical order
 * used elsewhere (the mode switch); this is only the gateway's layout, and
 * its keyboard order, so arrow keys always move the way the cards sit.
 */
export const GATEWAY_ORDER: readonly ObservatoryMode[] = [
  "explorer",
  "recruiter",
  "engineer",
];

export interface ModeGatewayContent {
  readonly title: string;
  readonly description: string;
  readonly contextLabel: string;
  readonly contextDescription: string;
}

export const MODE_GATEWAY_CONTENT: Record<ObservatoryMode, ModeGatewayContent> =
  {
    recruiter: {
      title: "Recruiter",
      description:
        "Evaluate flagship projects, engineering decisions, and demonstrated skills.",
      contextLabel: "Recruiter / Evaluation Lens",
      contextDescription:
        "A curated, high-signal view of the work, decisions, and impact.",
    },
    explorer: {
      title: "Explorer",
      description:
        "Discover experiments, hidden connections, and project stories.",
      contextLabel: "Explorer / Discovery Lens",
      contextDescription:
        "A connected view of experiments, stories, and the paths between them.",
    },
    engineer: {
      title: "Engineer",
      description:
        "Inspect architecture, implementation details, and technical trade-offs.",
      contextLabel: "Engineer / Technical Lens",
      contextDescription:
        "A deeper view of architecture, implementation, and the trade-offs behind the system.",
    },
  };

export function getNextGatewayMode(
  currentMode: ObservatoryMode,
  direction: 1 | -1,
): ObservatoryMode {
  const currentIndex = GATEWAY_ORDER.indexOf(currentMode);
  const nextIndex =
    (currentIndex + direction + GATEWAY_ORDER.length) % GATEWAY_ORDER.length;
  return GATEWAY_ORDER[nextIndex];
}

export function getNextMode(
  currentMode: ObservatoryMode,
  direction: 1 | -1,
): ObservatoryMode {
  const currentIndex = MODE_ORDER.indexOf(currentMode);
  const nextIndex =
    (currentIndex + direction + MODE_ORDER.length) % MODE_ORDER.length;
  return MODE_ORDER[nextIndex];
}

/** Seconds the gateway waits before entering Recruiter on the visitor's behalf. */
export const AUTO_ENTER_SECONDS = 6;
