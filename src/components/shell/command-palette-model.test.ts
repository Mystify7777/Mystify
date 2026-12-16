import { describe, expect, it } from "vitest";
import {
  buildSections,
  commandType,
  filterCommands,
  formatAgo,
  RECENT_LIMIT,
} from "@/components/shell/command-palette-model";
import type { CommandAction } from "@/components/shell/types";

const command = (
  id: string,
  label: string,
  extra: Partial<CommandAction> = {},
): CommandAction => ({ id, label, execute: () => {}, ...extra });

const COMMANDS = [
  command("projects.open", "Open Projects", { keywords: ["portfolio"] }),
  command("projects.open.halotask", "Open project: HaloTask Pro"),
  command("lab.refresh", "Refresh Lab"),
  command("shell.reset", "Reset layout"),
  command("chaos.open", "Open Chaos Controls"),
];

const titles = (mode: Parameters<typeof buildSections>[3], query = "") =>
  buildSections(COMMANDS, query, [], mode).map((section) => section.title);

describe("command palette model", () => {
  it("reads a badge from the ID, and an explicit type wins", () => {
    expect(COMMANDS.map(commandType)).toEqual([
      "NAV",
      "NAV",
      "ACT",
      "SYS",
      "SYS",
    ]);
    expect(commandType(command("live.open.x", "Live", { type: "NAV" }))).toBe(
      "NAV",
    );
    expect(commandType(command("live.open.x", "Live"))).toBe("NAV");
    expect(commandType(command("lab.sector", "Sector", { type: "DIS" }))).toBe(
      "DIS",
    );
    expect(commandType(command("x.y", "Y", { type: "ENT" }))).toBe("ENT");
    expect(commandType(command("x.layout", "L", { type: "LAY" }))).toBe("LAY");
  });

  it("requires every typed word to match", () => {
    expect(filterCommands(COMMANDS, "open halo").map((c) => c.id)).toEqual([
      "projects.open.halotask",
    ]);
    expect(filterCommands(COMMANDS, "portfolio")).toHaveLength(1);
    expect(filterCommands(COMMANDS, "  ")).toHaveLength(COMMANDS.length);
    expect(filterCommands(COMMANDS, "nothing here")).toEqual([]);
  });

  it("orders and names sections by mode, from the same commands", () => {
    expect(titles("recruiter")).toEqual([
      "Navigation commands",
      "Action commands",
      "System commands",
    ]);
    expect(titles("explorer")).toEqual([
      "Navigation commands",
      "Action commands",
      "System & tools",
    ]);
    // Engineer alone has Chaos, as its own section; the others keep it in System.
    expect(titles("engineer")).toEqual([
      "Navigation commands",
      "System commands",
      "Action commands",
      "Chaos controls",
    ]);
    const ids = (mode: "recruiter" | "engineer") =>
      buildSections(COMMANDS, "", [], mode)
        .flatMap((section) => section.commands)
        .map((item) => item.id)
        .sort();
    expect(ids("recruiter")).toEqual(ids("engineer"));
  });

  it("lists recent commands first, once, only when not searching", () => {
    const recent = [
      { id: "shell.reset", at: 5 },
      { id: "gone", at: 4 },
    ];
    const sections = buildSections(COMMANDS, "", recent, "explorer");
    expect(sections.map((section) => section.title)).toEqual([
      "Recently observed",
      "Navigation commands",
      "Action commands",
      "System & tools",
    ]);
    expect(sections[0].commands.map((item) => item.id)).toEqual([
      "shell.reset",
    ]);
    expect(sections[0].recentAt?.get("shell.reset")).toBe(5);
    // Not repeated below: System keeps only what was not recent.
    const system = buildSections(COMMANDS, "", recent, "recruiter").find(
      (section) => section.key === "SYS",
    );
    expect(system?.commands.map((item) => item.id)).toEqual(["chaos.open"]);
    expect(sections.at(-1)?.commands.map((item) => item.id)).toEqual([
      "chaos.open",
    ]);

    const searched = buildSections(COMMANDS, "reset", recent, "recruiter");
    expect(searched.map((section) => section.title)).toEqual([
      "System commands",
    ]);
  });

  it("holds at most eight recent commands", () => {
    const many = Array.from({ length: 12 }, (_, index) =>
      command(`a.open.${index}`, `Item ${index}`),
    );
    const recent = many.map((item, index) => ({ id: item.id, at: index }));
    const [first] = buildSections(many, "", recent, "recruiter");
    expect(first.commands).toHaveLength(RECENT_LIMIT);
  });

  it("keeps unavailable commands in their section, flagged", () => {
    const locked = command("lab.sector", "Sector", {
      type: "DIS",
      unavailable: "locked",
    });
    const [section] = buildSections([locked], "", [], "explorer");
    expect(section.title).toBe("Exploration commands");
    expect(section.badge).toBe("DIS");
    expect(section.commands[0].unavailable).toBe("locked");
  });

  it("words recency compactly", () => {
    expect(formatAgo(1_000, 20_000)).toBe("now");
    expect(formatAgo(0, 2 * 60_000)).toBe("2m ago");
    expect(formatAgo(0, 3 * 3_600_000)).toBe("3h ago");
    expect(formatAgo(0, 2 * 86_400_000)).toBe("2d ago");
    expect(formatAgo(10, 0)).toBe("now");
  });
});
