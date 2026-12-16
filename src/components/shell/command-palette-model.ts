import type { CommandAction, CommandType } from "@/components/shell/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";

/** Most commands the Recent area holds, per mode. */
export const RECENT_LIMIT = 8;

/**
 * A command's badge. An explicit `type` wins; otherwise it is read from the
 * ID, so every command registered before types existed keeps its badge.
 */
export function commandType(command: CommandAction): CommandType {
  if (command.type) return command.type;
  const { id } = command;
  if (id.startsWith("shell.") || id.startsWith("chaos.")) return "SYS";
  if (/\.open(\.|$)/.test(id)) return "NAV";
  return "ACT";
}

export const isChaosCommand = (command: CommandAction) =>
  command.id.startsWith("chaos.");

/** Every word typed must appear in the label, description or keywords. */
export function filterCommands(
  commands: readonly CommandAction[],
  query: string,
): CommandAction[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...commands];
  return commands.filter((command) => {
    const text = [
      command.label,
      command.description,
      ...(command.keywords ?? []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export interface RecentEntry {
  id: string;
  /** Epoch milliseconds of the last run. */
  at: number;
}

type SectionKey = CommandType | "chaos";

interface SectionSpec {
  key: SectionKey;
  title: string;
}

/**
 * What each mode calls its sections and the order it shows them in. Every mode
 * lists every type, so a command is never left without a section; a mode only
 * changes emphasis. Chaos is its own section, and only Engineer has it.
 */
const LAYOUT: Record<ObservatoryMode, readonly SectionSpec[]> = {
  recruiter: [
    { key: "NAV", title: "Navigation commands" },
    { key: "LAY", title: "Layout commands" },
    { key: "ACT", title: "Action commands" },
    { key: "SYS", title: "System commands" },
    { key: "DIS", title: "Discovery commands" },
    { key: "ENT", title: "Entities" },
  ],
  explorer: [
    { key: "NAV", title: "Navigation commands" },
    { key: "DIS", title: "Exploration commands" },
    { key: "ENT", title: "Entities" },
    { key: "ACT", title: "Action commands" },
    { key: "LAY", title: "Layout commands" },
    { key: "SYS", title: "System & tools" },
  ],
  engineer: [
    { key: "NAV", title: "Navigation commands" },
    { key: "SYS", title: "System commands" },
    { key: "ACT", title: "Action commands" },
    { key: "LAY", title: "Layout commands" },
    { key: "DIS", title: "Discovery commands" },
    { key: "ENT", title: "Entities" },
    { key: "chaos", title: "Chaos controls" },
  ],
};

export const RECENT_TITLE: Record<ObservatoryMode, string> = {
  recruiter: "Recent commands",
  explorer: "Recently observed",
  engineer: "Recent commands",
};

export interface PaletteSection {
  key: string;
  title: string;
  /** The type badge shown beside the title. Absent for Recent. */
  badge?: CommandType;
  commands: CommandAction[];
  /** Set on the Recent section: when each command last ran. */
  recentAt?: ReadonlyMap<string, number>;
}

function sectionKey(command: CommandAction, mode: ObservatoryMode): SectionKey {
  return mode === "engineer" && isChaosCommand(command)
    ? "chaos"
    : commandType(command);
}

/**
 * Sections in display order. With no query, recently run commands come first
 * (and are not repeated below); a query shows matches in their sections.
 * Recent entries whose command is no longer registered are dropped here.
 */
export function buildSections(
  commands: readonly CommandAction[],
  query: string,
  recent: readonly RecentEntry[],
  mode: ObservatoryMode,
): PaletteSection[] {
  const matches = filterCommands(commands, query);
  const searching = query.trim() !== "";

  const recentCommands: CommandAction[] = [];
  const recentAt = new Map<string, number>();
  if (!searching) {
    for (const entry of recent.slice(0, RECENT_LIMIT)) {
      const command = matches.find((item) => item.id === entry.id);
      if (command && !recentAt.has(command.id)) {
        recentCommands.push(command);
        recentAt.set(command.id, entry.at);
      }
    }
  }

  const sections: PaletteSection[] = recentCommands.length
    ? [
        {
          key: "recent",
          title: RECENT_TITLE[mode],
          commands: recentCommands,
          recentAt,
        },
      ]
    : [];
  for (const spec of LAYOUT[mode]) {
    const inSection = matches.filter(
      (command) =>
        !recentAt.has(command.id) && sectionKey(command, mode) === spec.key,
    );
    if (inSection.length) {
      sections.push({
        key: spec.key,
        title: spec.title,
        badge: spec.key === "chaos" ? "SYS" : spec.key,
        commands: inSection,
      });
    }
  }
  return sections;
}

/** "now", "2m ago", "3h ago", "4d ago". Pure; the caller supplies the clock. */
export function formatAgo(at: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - at) / 1_000));
  if (seconds < 60) return "now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
