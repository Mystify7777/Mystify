import { effectiveMode } from "@/components/shell/apps/registry";
import { MODE_WINDOW_LIMIT } from "@/components/shell/apps/contract";
import type { CommandAction } from "@/components/shell/types";
import { canReorderDock } from "@/components/shell/dock-order";
import {
  GUIDE_CONTENT,
  RESUME_LINK,
  type GuideQuestion,
} from "@/features/assistant/content";
import { RECRUITER_RESUME_PATH } from "@/features/recruiter/recruiter-content";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export interface GuideStop {
  readonly id: string;
  readonly label: string;
  readonly why: string;
  /** Runs the shell command. Absent for a plain link. */
  readonly execute?: () => void;
  readonly href?: string;
}

export interface GuideFact {
  readonly label: string;
  readonly value: string;
}

export interface AssistantView {
  readonly mode: ObservatoryMode;
  readonly label: string;
  readonly intro: string;
  readonly stops: readonly GuideStop[];
  readonly questions: readonly GuideQuestion[];
  /** The question whose answer is showing, or null. */
  readonly selected: GuideQuestion | null;
  readonly facts: readonly GuideFact[];
}

const MODE_NAME: Record<ObservatoryMode, string> = {
  recruiter: "Recruiter",
  explorer: "Explorer",
  engineer: "Engineer",
};

/**
 * What the guide shows in a mode. Pure.
 *
 * `commands` are the shell's registered commands. A destination appears only
 * if its command is there and is not unavailable, so the guide offers exactly
 * what the visitor can open now, under the label the shell itself uses. An
 * unrecognised `view` (a question that no longer exists) selects nothing.
 */
export function buildAssistantView(
  mode: ObservatoryMode | null,
  commands: readonly CommandAction[],
  view?: string,
): AssistantView {
  const active = effectiveMode(mode);
  const content = GUIDE_CONTENT[active];

  const stops: GuideStop[] = [];
  for (const destination of content.destinations) {
    const command = commands.find((item) => item.id === destination.command);
    if (!command || command.unavailable) continue;
    stops.push({
      id: command.id,
      label: command.label,
      why: destination.why,
      execute: command.execute,
    });
  }
  if (active === "recruiter") {
    stops.push({
      id: "resume",
      label: RESUME_LINK.label,
      why: RESUME_LINK.why,
      href: RECRUITER_RESUME_PATH,
    });
  }

  const facts: GuideFact[] = [
    { label: "Mode", value: MODE_NAME[active] },
    {
      label: "Windows at once",
      value: String(MODE_WINDOW_LIMIT[active]),
    },
    { label: "Command palette", value: "Ctrl+K or ⌘K" },
    {
      label: "Dock order",
      value: canReorderDock(active) ? "Alt + arrow keys" : "Fixed",
    },
  ];

  return {
    mode: active,
    label: content.label,
    intro: content.intro,
    stops,
    questions: content.questions,
    selected: content.questions.find((item) => item.id === view) ?? null,
    facts,
  };
}
