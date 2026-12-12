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
  windowStates: [
    { title: "Terminal", state: "open" },
    { title: "Lab", state: "minimized" },
  ],
  now: new Date(2026, 0, 2, 3, 4, 5),
  secondsSinceLoad: 3725,
  history: ["status", "history"],
  version: "9.9.9",
  visitor: { name: "Ada Example", role: "Engineer" },
  registryCounts: { projects: 12, constraints: 0 },
  chaos: [
    { label: "Status readout", off: true },
    { label: "Connection indicator", off: false },
  ],
  storage: [{ key: "observatory.mode", size: 8 }],
  environment: {
    viewport: "1280x720",
    reducedMotion: true,
    language: "en-GB",
    pixelRatio: 2,
  },
};
const EXPLORER: TerminalContext = { ...CONTEXT, mode: "explorer" };
const RECRUITER: TerminalContext = { ...CONTEXT, mode: "recruiter" };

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
    expect(run("frobnicate").lines[0]).toMatch(/unknown command: frobnicate/);
    expect(run("constructor").lines[0]).toMatch(/unknown command/);
  });
});

describe("everyday commands", () => {
  it("answers from real values it was given", () => {
    expect(run("whoami").lines[0]).toBe("visitor (engineer perspective)");
    expect(run("about").lines[0]).toBe("Ada Example · Engineer");
    expect(run("version").lines[0]).toBe("Mystify Observatory v9.9.9");
    expect(run("session").lines[0]).toContain("01:02:05");
    expect(run("date").lines[0]).toContain("2026");
    expect(run("echo hello   there").lines).toEqual(["hello there"]);
    expect(run("ls").lines[0]).toBe("lab  projects");
  });

  it("lists what was typed, numbered", () => {
    expect(run("history").lines).toEqual(["  1  status", "  2  history"]);
  });

  it("lists every everyday command in help, and none of the hidden ones", () => {
    const help = run("help").lines.join("\n");
    for (const name of [
      "whoami",
      "about",
      "date",
      "session",
      "history",
      "version",
      "echo",
      "ls",
    ]) {
      expect(help).toContain(name);
    }
    expect(help).not.toMatch(/\b(sudo|who|trace|coffee|stop)\b/);
  });
});

describe("easter eggs", () => {
  it.each([
    ["sudo make me a sandwich", /no root/],
    ["rm -rf /", /refusing/],
    ["exit", /nowhere else/],
    ["hello", /observer/],
    ["cd ..", /not that kind/],
    ["coffee", /418/],
    ["42", /the answer/],
  ])("%s", (input, reply) => {
    for (const context of [CONTEXT, EXPLORER]) {
      expect(runTerminalCommand(input, context).lines[0]).toMatch(reply);
    }
  });
});

describe("Explorer's hidden commands", () => {
  const ask = (input: string, context = EXPLORER) =>
    runTerminalCommand(input, context).lines[0];

  it("speak in the signal log format, lowercase", () => {
    for (const name of ["who", "what", "when", "why", "trace", "where"]) {
      expect(ask(name)).toMatch(/^03:04:05 {2}\[[a-z]+\] {2}[^A-Z]+$/);
    }
  });

  it("say only what is true", () => {
    expect(ask("what")).toContain("2 projects are kept here");
    expect(ask("when")).toContain("01:02:05 ago");
    expect(ask("trace")).toContain("no entity has been recorded");
  });

  it("answers where from the open windows, never from a location", () => {
    expect(ask("where", { ...EXPLORER, openWindows: ["Terminal"] })).toContain(
      "you are near terminal",
    );
    expect(ask("where", { ...EXPLORER, openWindows: [] })).toContain(
      "somewhere",
    );
    expect(
      ask("where", { ...EXPLORER, openWindows: ["Lab", "Projects"] }),
    ).toContain("already looking at the answer");
  });

  it("stay hidden from help, and unknown outside Explorer", () => {
    expect(runTerminalCommand("help", EXPLORER).lines.join("\n")).not.toMatch(
      /\bwho\b|trace/,
    );
    expect(runTerminalCommand("help", EXPLORER).lines.at(-1)).toBe(
      "not everything is listed.",
    );
    expect(ask("who", CONTEXT)).toMatch(/unknown command: who/);
    expect(ask("who", RECRUITER)).toMatch(/unknown command: who/);
  });
});

describe("Engineer's commands", () => {
  it("report real readings", () => {
    expect(run("windows").lines).toEqual([
      "Terminal          open",
      "Lab               minimized",
    ]);
    expect(run("chaos").lines[0]).toContain("off");
    expect(run("chaos").lines[1]).toContain("on");
    expect(run("registry").lines[0]).toContain("12");
    expect(run("env").lines.join("\n")).toContain("1280x720");
    expect(run("env").lines.join("\n")).toContain("reduced");
    expect(run("storage").lines[0]).toContain("observatory.mode");
    expect(run("commands").lines[0]).toBe("5 registered");
    expect(run("stop").lines).toEqual(["stop."]);
  });

  it("are listed for Engineer, and unknown elsewhere", () => {
    expect(run("help").lines.join("\n")).toContain("engineer tools");
    for (const name of [
      "windows",
      "chaos",
      "registry",
      "env",
      "storage",
      "commands",
      "stop",
    ]) {
      expect(runTerminalCommand(name, EXPLORER).lines[0]).toMatch(
        /unknown command/,
      );
    }
    expect(runTerminalCommand("help", EXPLORER).lines.join("\n")).not.toContain(
      "engineer tools",
    );
  });
});
