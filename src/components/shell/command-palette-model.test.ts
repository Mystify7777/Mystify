import { describe, expect, it } from "vitest";
import {
  buildSections,
  commandGroup,
  filterCommands,
} from "@/components/shell/command-palette-model";
import type { CommandAction } from "@/components/shell/types";

const command = (id: string, label: string, keywords?: string[]) =>
  ({ id, label, keywords, execute: () => {} }) satisfies CommandAction;

const COMMANDS = [
  command("projects.open", "Open Projects", ["portfolio"]),
  command("projects.open.halotask", "Open project: HaloTask Pro"),
  command("lab.refresh", "Refresh Lab"),
  command("shell.reset", "Reset layout"),
];

describe("command palette model", () => {
  it("groups commands from their IDs", () => {
    expect(COMMANDS.map((item) => commandGroup(item.id))).toEqual([
      "navigate",
      "navigate",
      "action",
      "system",
    ]);
  });

  it("requires every typed word to match", () => {
    expect(filterCommands(COMMANDS, "open halo").map((c) => c.id)).toEqual([
      "projects.open.halotask",
    ]);
    expect(filterCommands(COMMANDS, "portfolio")).toHaveLength(1);
    expect(filterCommands(COMMANDS, "  ")).toHaveLength(4);
    expect(filterCommands(COMMANDS, "nothing here")).toEqual([]);
  });

  it("lists recent commands first, once, only when not searching", () => {
    const sections = buildSections(COMMANDS, "", ["shell.reset", "gone"]);
    expect(sections.map((section) => section.title)).toEqual([
      "Recent",
      "Navigate",
      "Actions",
    ]);
    expect(sections[0].commands.map((item) => item.id)).toEqual([
      "shell.reset",
    ]);

    const searched = buildSections(COMMANDS, "reset", ["shell.reset"]);
    expect(searched.map((section) => section.title)).toEqual(["System"]);
  });
});
