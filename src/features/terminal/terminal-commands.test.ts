import { describe, expect, it } from "vitest";
import {
  runTerminalCommand,
  type TerminalContext,
} from "@/features/terminal/terminal-commands";

const CONTEXT: TerminalContext = {
  mode: "engineer",
  openWindows: ["Terminal", "Projects"],
  notifications: 2,
  log: [
    { at: "10:00:01", text: "Projects opened." },
    { at: "10:00:05", text: "Lab opened." },
  ],
  projects: [
    { id: "halotask", name: "HaloTask Pro", status: "active" },
    { id: "devlens", name: "DevLens", status: "archived" },
  ],
  commandIds: new Set([
    "lab.open",
    "projects.open",
    "terminal.open",
    "projects.open.halotask",
    "shell.open-palette",
  ]),
  online: true,
  secure: false,
};

const run = (input: string) => runTerminalCommand(input, CONTEXT);

describe("terminal commands", () => {
  it("ignores empty input and lists help", () => {
    expect(run("   ").lines).toEqual([]);
    expect(run("help").lines.join("\n")).toContain("open <target>");
  });

  it("clears the screen", () => {
    expect(run("clear").clear).toBe(true);
  });

  it("reports real session state", () => {
    const text = run("status").lines.join("\n");
    expect(text).toContain("engineer");
    expect(text).toContain("2 open (Terminal, Projects)");
    expect(text).toContain("online, not encrypted");
  });

  it("prints the newest log lines, and rejects a bad count", () => {
    expect(run("log 1").lines).toEqual(["[10:00:05] Lab opened."]);
    expect(run("log").lines).toHaveLength(2);
    expect(run("log nope").lines[0]).toMatch(/^\[ERROR\] usage/);
    expect(runTerminalCommand("log", { ...CONTEXT, log: [] }).lines).toEqual([
      "no events recorded yet",
    ]);
  });

  it("lists projects from the registry data it was given", () => {
    const [first] = run("projects").lines;
    expect(first).toContain("halotask");
    expect(first).toContain("active");
  });

  it("opens an app or a project through a registered command", () => {
    expect(run("open lab").execute).toBe("lab.open");
    expect(run("open halotask").execute).toBe("projects.open.halotask");
    expect(run("open HaloTask Pro").execute).toBe("projects.open.halotask");
  });

  it("refuses unknown targets, itself, and unregistered projects", () => {
    expect(run("open nowhere").execute).toBeUndefined();
    expect(run("open nowhere").lines[1]).toContain("apps: lab, projects.");
    expect(run("open terminal").execute).toBeUndefined();
    expect(run("open devlens").execute).toBeUndefined();
    expect(run("open").lines[0]).toMatch(/usage/);
    expect(run("sudo").lines[0]).toMatch(/unknown command: sudo/);
  });
});
