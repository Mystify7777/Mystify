/**
 * The sky: a chart of every Terminal command, shown a group at a time. Listed
 * groups spell their commands out. Hidden groups give a hint and show only the
 * commands the visitor has already typed, so the rest stay to be found.
 *
 * The groups are data. The commands and their descriptions come from the
 * command table itself (see `skyEntries` in terminal-commands.ts).
 */

export type SkyGroupId =
  | "orientation"
  | "wayfinding"
  | "instruments"
  | "engineer"
  | "chatter"
  | "refusals"
  | "origin"
  | "questions";

interface SkyGroup {
  id: SkyGroupId;
  /** Present on a hidden group: what to try. Absent: every command is listed. */
  hint?: string;
}

export const SKY_GROUPS: readonly SkyGroup[] = [
  { id: "orientation" },
  { id: "wayfinding" },
  { id: "instruments" },
  { id: "engineer" },
  {
    id: "chatter",
    hint: "greet it. test the line. ask for a cup. ask for the answer.",
  },
  {
    id: "refusals",
    hint: "ask for the keys. delete something. try to leave, to move, to edit.",
  },
  {
    id: "origin",
    hint: "ask who made this. ask for the one before it all.",
  },
  {
    id: "questions",
    hint: "ask what a reporter asks, and where you are. then follow something.",
  },
];

/** Which group a command the shell declares belongs to, by its typed name. */
export const DECLARED_GROUP: Readonly<Record<string, SkyGroupId>> = {
  palette: "wayfinding",
  live: "wayfinding",
  insights: "instruments",
  owner: "instruments",
  replay: "instruments",
  "reset-intro": "instruments",
};

/** One command, already filtered to the mode the visitor is in. */
export interface SkyEntry {
  name: string;
  group: SkyGroupId;
  /** Absent for a hidden command: there is nothing to list. */
  help?: [usage: string, description: string];
}

export type SkyResult =
  { lines: string[] } | { unknown: string; groups: string[] };

const pad = (value: string, width: number) => value.padEnd(width, " ");

/** `tried` holds the first words the visitor has typed this session. */
export function lookAtSky(
  words: readonly string[],
  entries: readonly SkyEntry[],
  tried: ReadonlySet<string>,
): SkyResult {
  const groups = SKY_GROUPS.filter((group) =>
    entries.some((entry) => entry.group === group.id),
  );
  const membersOf = (id: SkyGroupId) =>
    entries.filter((entry) => entry.group === id);
  const litIn = (id: SkyGroupId) =>
    membersOf(id).filter((entry) => tried.has(entry.name)).length;

  const wanted = words.join(" ").toLowerCase();
  if (!wanted) {
    return {
      lines: [
        `the sky holds ${groups.length} groups. look closer: sky <group>`,
        "",
        ...groups.map(
          (group) =>
            pad(group.id, 14) +
            (group.hint
              ? `${litIn(group.id)} of ${membersOf(group.id).length} lit`
              : `${membersOf(group.id).length} stars`),
        ),
      ],
    };
  }

  const near = groups.filter((group) => group.id.startsWith(wanted));
  const group =
    groups.find((item) => item.id === wanted) ??
    (near.length === 1 ? near[0] : undefined);
  if (!group) return { unknown: wanted, groups: groups.map((item) => item.id) };

  const members = membersOf(group.id);
  if (!group.hint) {
    return {
      lines: [
        group.id,
        ...members.map((entry) => {
          const [usage, description] = entry.help ?? [entry.name, ""];
          return `${pad(usage, 18)}${description}`;
        }),
      ],
    };
  }
  return {
    lines: [
      `${group.id}  ${litIn(group.id)} of ${members.length} lit`,
      group.hint,
      members
        .map((entry) => (tried.has(entry.name) ? entry.name : "·"))
        .join("  "),
    ],
  };
}
