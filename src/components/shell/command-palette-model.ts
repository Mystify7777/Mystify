import type { CommandAction } from "@/components/shell/types";

export type CommandGroup = "navigate" | "action" | "system";

export const GROUP_ORDER: readonly CommandGroup[] = [
  "navigate",
  "action",
  "system",
];

export const GROUP_LABEL: Record<
  CommandGroup,
  { title: string; badge: string }
> = {
  navigate: { title: "Navigate", badge: "NAV" },
  action: { title: "Actions", badge: "ACT" },
  system: { title: "System", badge: "SYS" },
};

/** Where a command sits, read from its ID. Nothing extra is registered. */
export function commandGroup(id: string): CommandGroup {
  if (id.startsWith("shell.") || id.startsWith("chaos.")) return "system";
  if (id.endsWith(".open") || id.startsWith("projects.open.")) {
    return "navigate";
  }
  return "action";
}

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

export interface PaletteSection {
  key: string;
  title: string;
  badge?: string;
  commands: CommandAction[];
}

/**
 * Sections in display order. With no query, recently run commands come first
 * (and are not repeated below); a query shows matches in their groups.
 */
export function buildSections(
  commands: readonly CommandAction[],
  query: string,
  recentIds: readonly string[],
): PaletteSection[] {
  const matches = filterCommands(commands, query);
  const searching = query.trim() !== "";
  const recent = searching
    ? []
    : recentIds.flatMap(
        (id) => matches.find((command) => command.id === id) ?? [],
      );
  const recentSet = new Set(recent.map((command) => command.id));

  const sections: PaletteSection[] = recent.length
    ? [{ key: "recent", title: "Recent", commands: recent }]
    : [];
  for (const group of GROUP_ORDER) {
    const inGroup = matches.filter(
      (command) =>
        commandGroup(command.id) === group && !recentSet.has(command.id),
    );
    if (inGroup.length) {
      sections.push({
        key: group,
        title: GROUP_LABEL[group].title,
        badge: GROUP_LABEL[group].badge,
        commands: inGroup,
      });
    }
  }
  return sections;
}
