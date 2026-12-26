import { describe, expect, it } from "vitest";
import {
  isBuiltInCommand,
  untaggedBuiltIns,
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
    {
      id: "halotask",
      name: "HaloTask Pro",
      status: "active",
      summary: "An offline-first task manager.",
      technologies: ["React", "IndexedDB"],
    },
    {
      id: "devlens",
      name: "DevLens",
      status: "archived",
      summary: "Developer tooling for inspecting events.",
      technologies: ["TypeScript"],
    },
    {
      id: "cybershield",
      name: "CyberShield",
      status: "completed",
      summary: "A security awareness platform.",
      technologies: ["React", "FastAPI"],
    },
  ],
  featured: ["cybershield", "halotask"],
  actions: [],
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
    ["coffee", /418/],
    ["answer", /the answer/],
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
    expect(ask("what")).toContain("3 projects are kept here");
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
      "not everything is listed. look up.",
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

const names = (context: TerminalContext) =>
  runTerminalCommand("help", context)
    .lines.filter((line) => line && !line.startsWith("not everything"))
    .map((line) => line.trim().split(/\s+/)[0])
    .filter((word) => word !== "engineer");

const known = (input: string, context: TerminalContext) =>
  !/unknown command/.test(runTerminalCommand(input, context).lines[0] ?? "");

describe("the mode matrix", () => {
  const BASE = [
    "help",
    "clear",
    "about",
    "projects",
    "search",
    "open",
    "ls",
    "cd",
  ];
  const EXPLORING = [
    "status",
    "log",
    "whoami",
    "date",
    "session",
    "history",
    "version",
    "echo",
  ];
  const ENGINEER = [
    "windows",
    "chaos",
    "registry",
    "env",
    "storage",
    "commands",
  ];

  it("lists exactly what each mode can run", () => {
    expect(names(RECRUITER).sort()).toEqual([...BASE].sort());
    expect(names(EXPLORER).sort()).toEqual([...BASE, ...EXPLORING].sort());
    expect(names(CONTEXT).sort()).toEqual(
      [...BASE, ...EXPLORING, ...ENGINEER].sort(),
    );
  });

  it("does not let a restricted command run by typing its name", () => {
    for (const name of [...EXPLORING, ...ENGINEER]) {
      expect(known(name, RECRUITER), `recruiter ${name}`).toBe(false);
    }
    for (const name of ENGINEER) {
      expect(known(name, EXPLORER), `explorer ${name}`).toBe(false);
    }
    // Unlisted ones too, and whatever the casing.
    for (const name of ["stop", "who", "trace", "WINDOWS", "Status"]) {
      expect(known(name, RECRUITER), `recruiter ${name}`).toBe(false);
    }
    expect(known("who", CONTEXT)).toBe(false);
  });

  it("answers every listed command in the mode that lists it", () => {
    for (const [context, list] of [
      [RECRUITER, BASE],
      [EXPLORER, [...BASE, ...EXPLORING]],
      [CONTEXT, [...BASE, ...EXPLORING, ...ENGINEER]],
    ] as const) {
      for (const name of list) {
        expect(known(name, context), `${context.mode} ${name}`).toBe(true);
      }
    }
  });

  it("reads the mode it is given each time, not a remembered one", () => {
    expect(known("status", CONTEXT)).toBe(true);
    expect(known("status", { ...CONTEXT, mode: "recruiter" })).toBe(false);
    expect(known("status", { ...CONTEXT, mode: "explorer" })).toBe(true);
  });

  it("keeps Recruiter's help short and free of session readings", () => {
    const help = runTerminalCommand("help", RECRUITER).lines.join("\n");
    expect(help).toContain("search <term>");
    expect(help).not.toMatch(/\b(status|log|history|session|windows)\b/);
    expect(help).not.toContain("engineer tools");
    expect(help).not.toContain("not everything is listed");
  });
});

describe("mode-dependent responses", () => {
  const ids = (context: TerminalContext, input: string) =>
    runTerminalCommand(input, context)
      .lines.filter((line) => /^[a-z]/.test(line) && line.includes("  "))
      .map((line) => line.split(/\s+/)[0]);

  it("shows Recruiter the featured projects, in the featured order", () => {
    expect(ids(RECRUITER, "projects")).toEqual(["cybershield", "halotask"]);
    expect(runTerminalCommand("projects", RECRUITER).lines.at(-1)).toContain(
      "search <term> finds the rest",
    );
    expect(ids(EXPLORER, "projects")).toEqual([
      "halotask",
      "devlens",
      "cybershield",
    ]);
    expect(ids(CONTEXT, "projects")).toHaveLength(3);
  });

  it("searches the same records in every mode, with more detail outside Recruiter", () => {
    const concise = runTerminalCommand("search react", RECRUITER).lines;
    expect(concise).toHaveLength(2);
    expect(concise.join("\n")).not.toContain("matched");

    const full = runTerminalCommand("search react", EXPLORER).lines;
    expect(full).toHaveLength(2);
    expect(full[0]).toContain("matched technology");
    expect(runTerminalCommand("search react", CONTEXT).lines).toEqual(full);
  });

  it("matches name, summary and technology, every word, any case", () => {
    const hit = (term: string) =>
      runTerminalCommand(`search ${term}`, EXPLORER).lines.map(
        (line) => line.split(/\s+/)[0],
      );
    expect(hit("HALOTASK")).toEqual(["halotask"]);
    expect(hit("offline")).toEqual(["halotask"]);
    expect(hit("fastapi")).toEqual(["cybershield"]);
    expect(hit("react indexeddb")).toEqual(["halotask"]);
    expect(runTerminalCommand("search golang", RECRUITER).lines).toEqual([
      'no projects match "golang"',
    ]);
    expect(runTerminalCommand("search", RECRUITER).lines[0]).toMatch(/usage/);
  });

  it("opens the same projects in every mode", () => {
    for (const context of [RECRUITER, EXPLORER, CONTEXT]) {
      expect(runTerminalCommand("open halotask", context).execute).toBe(
        "projects.open.halotask",
      );
    }
  });
});

describe("the creator command", () => {
  it.each(["creator", "progenitor"])(
    "%s names the author, the same in every mode",
    (name) => {
      for (const context of [RECRUITER, EXPLORER, CONTEXT]) {
        expect(runTerminalCommand(name, context).lines).toEqual([
          "Aryan Kumar",
          "github: Mystify7777",
          "https://github.com/Mystify7777",
        ]);
      }
      expect(runTerminalCommand(name.toUpperCase(), RECRUITER).lines[0]).toBe(
        "Aryan Kumar",
      );
    },
  );

  it("stays out of help, and does not follow the portfolio's identity content", () => {
    for (const context of [RECRUITER, EXPLORER, CONTEXT]) {
      const help = runTerminalCommand("help", context).lines.join("\n");
      expect(help).not.toMatch(/creator|progenitor/);
    }
    const renamed = {
      ...CONTEXT,
      visitor: { name: "Someone Else", role: "X" },
    };
    expect(runTerminalCommand("creator", renamed).lines[0]).toBe("Aryan Kumar");
  });
});

describe("actions the shell declares", () => {
  const live = (id: string, ...arguments_: string[]) => ({
    id: `live.open.${id}`,
    binding: {
      name: "live",
      arguments: arguments_,
      usage: "live <project>",
      description: "open a hosted project",
    },
  });
  const palette = {
    id: "shell.open-palette",
    binding: {
      name: "palette",
      aliases: ["cmd"],
      usage: "palette",
      description: "open the command palette",
    },
  };
  const entrance = {
    id: "shell.replay-explorer-boot",
    binding: {
      name: "replay",
      arguments: ["entrance"],
      usage: "replay <intro|entrance>",
      description: "play the intro again",
      modes: ["explorer"] as const,
    },
  };
  const withActions = (
    actions: TerminalContext["actions"],
    mode: TerminalContext["mode"] = "engineer",
  ): TerminalContext => ({ ...CONTEXT, mode, actions });
  const actions = [
    palette,
    live("halotask", "halotask", "halotask pro"),
    live("devlens", "devlens"),
    entrance,
  ];

  it("runs the declared action by name or alias", () => {
    for (const input of ["palette", "PALETTE", "cmd"]) {
      expect(runTerminalCommand(input, withActions(actions))).toEqual({
        lines: ["open the command palette"],
        execute: "shell.open-palette",
      });
    }
  });

  it("picks the target by id or by name, ignoring case", () => {
    const context = withActions(actions);
    expect(runTerminalCommand("live devlens", context).execute).toBe(
      "live.open.devlens",
    );
    expect(runTerminalCommand("live HaloTask Pro", context).execute).toBe(
      "live.open.halotask",
    );
  });

  it("explains a missing or unknown target", () => {
    const context = withActions(actions);
    expect(runTerminalCommand("live", context).lines).toEqual([
      "[ERROR] usage: live <project>",
    ]);
    expect(runTerminalCommand("live nope", context).lines).toEqual([
      '[ERROR] no "nope" for live',
      "live: halotask, devlens",
    ]);
    expect(runTerminalCommand("palette now", context).execute).toBeUndefined();
  });

  it("offers an action only in the modes its binding names", () => {
    expect(
      runTerminalCommand("replay entrance", withActions(actions)).lines[0],
    ).toMatch(/unknown command: replay/);
    expect(
      runTerminalCommand("replay entrance", withActions(actions, "explorer"))
        .execute,
    ).toBe("shell.replay-explorer-boot");
  });

  it("keeps Recruiter's terminal to the actions bound for it", () => {
    const intro = {
      id: "shell.replay-intro",
      binding: {
        name: "replay",
        arguments: ["intro"],
        usage: "replay <intro|entrance>",
        description: "play the intro again",
        modes: ["explorer", "engineer"] as const,
      },
    };
    const context = withActions([palette, intro], "recruiter");
    expect(runTerminalCommand("palette", context).execute).toBe(
      "shell.open-palette",
    );
    expect(runTerminalCommand("replay intro", context).lines[0]).toMatch(
      /unknown command: replay/,
    );
    expect(runTerminalCommand("help", context).lines.join("\n")).not.toContain(
      "replay",
    );
  });

  it("does not run an action that is unavailable", () => {
    const result = runTerminalCommand(
      "palette",
      withActions([{ ...palette, unavailable: "disabled" }]),
    );
    expect(result.execute).toBeUndefined();
    expect(result.lines[0]).toMatch(/palette is not available/);
  });

  it("lists each name once in help, only where it can be typed", () => {
    const help = (context: TerminalContext) =>
      runTerminalCommand("help", context).lines.join("\n");
    const engineer = help(withActions(actions));
    expect(engineer.match(/live <project>/g)).toHaveLength(1);
    expect(engineer).toContain("open the command palette");
    expect(engineer).not.toContain("replay <intro|entrance>");
    expect(help(withActions(actions, "explorer"))).toContain(
      "replay <intro|entrance>",
    );
  });

  it("keeps the built-in commands first, and chaos read-only", () => {
    const shadow = {
      ...palette,
      binding: { ...palette.binding, name: "status" },
    };
    expect(
      runTerminalCommand("status", withActions([shadow])).execute,
    ).toBeUndefined();
    expect(isBuiltInCommand("STATUS")).toBe(true);
    expect(runTerminalCommand("chaos", withActions(actions)).execute).toBe(
      undefined,
    );
  });
});

describe("the sky", () => {
  const sky = (input: string, context: TerminalContext = CONTEXT) =>
    runTerminalCommand(input, context).lines;
  const groupsOf = (lines: string[]) =>
    lines.slice(2).map((line) => line.split(/\s+/)[0]);
  const declared = [
    {
      id: "shell.open-palette",
      binding: {
        name: "palette",
        usage: "palette",
        description: "open the command palette",
      },
    },
  ];

  it("is a clue at the end of help, for Explorer and Engineer only", () => {
    for (const context of [EXPLORER, CONTEXT]) {
      expect(sky("help", context).at(-1)).toBe(
        "not everything is listed. look up.",
      );
    }
    expect(sky("help", RECRUITER).join("\n")).not.toContain("look up");
    expect(sky("sky", RECRUITER)[0]).toMatch(/unknown command: sky/);
    expect(sky("look up", RECRUITER)[0]).toMatch(/unknown command: look/);
  });

  it("opens on the groups, not on every command", () => {
    const lines = sky("look up", CONTEXT);
    expect(lines[0]).toBe("the sky holds 7 groups. look closer: sky <group>");
    expect(groupsOf(lines)).toEqual([
      "orientation",
      "wayfinding",
      "instruments",
      "engineer",
      "chatter",
      "refusals",
      "origin",
    ]);
    expect(lines.join("\n")).not.toContain("hello");
    expect(sky("stars", CONTEXT)).toEqual(lines);
    expect(sky("sky", CONTEXT)).toEqual(lines);
  });

  it("shows each mode only the groups it can use", () => {
    expect(groupsOf(sky("sky", EXPLORER))).toEqual([
      "orientation",
      "wayfinding",
      "instruments",
      "chatter",
      "refusals",
      "origin",
      "questions",
    ]);
  });

  it("spells out a listed group exactly as help words it", () => {
    const help = sky("help", CONTEXT).join("\n");
    for (const group of [
      "orientation",
      "wayfinding",
      "instruments",
      "engineer",
    ]) {
      const [, ...lines] = sky(`sky ${group}`, CONTEXT);
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) expect(help).toContain(line);
    }
  });

  it("lists every command help lists, in some group, in every mode", () => {
    for (const context of [EXPLORER, CONTEXT]) {
      const withActions = { ...context, actions: declared };
      const charted = ["orientation", "wayfinding", "instruments", "engineer"]
        .flatMap((group) => sky(`sky ${group}`, withActions).slice(1))
        .map((line) => line.trim().split(/\s+/)[0]);
      const helped = sky("help", withActions)
        .filter(
          (line) =>
            line &&
            !line.startsWith("not everything") &&
            line !== "engineer tools",
        )
        .map((line) => line.trim().split(/\s+/)[0]);
      expect(helped.filter((word) => !charted.includes(word))).toEqual([]);
    }
  });

  it("gives every command but the chart a group", () => {
    expect(untaggedBuiltIns()).toEqual(["sky"]);
  });

  it("names a hidden command only once the visitor has typed it", () => {
    const before = sky("sky chatter", CONTEXT);
    expect(before[0]).toBe("chatter  0 of 5 lit");
    expect(before[2]).toBe("·  ·  ·  ·  ·");

    const after = sky("sky chatter", {
      ...CONTEXT,
      history: ["Hello", "answer now", "sky chatter"],
    });
    expect(after[0]).toBe("chatter  2 of 5 lit");
    // Each command keeps its own place on the chart, lit or not.
    expect(after[2]).toBe("hello  ·  ·  ·  answer");
    expect(sky("sky", { ...CONTEXT, history: ["hello"] }).join("\n")).toContain(
      "1 of 5 lit",
    );
  });

  it("charts the author's commands without printing them", () => {
    expect(sky("sky origin", CONTEXT)).toEqual([
      "origin  0 of 2 lit",
      "ask who made this. ask for the one before it all.",
      "·  ·",
    ]);
    const lit = sky("sky origin", { ...CONTEXT, history: ["creator"] });
    expect(lit[0]).toBe("origin  1 of 2 lit");
    expect(lit.join("\n")).not.toContain("Aryan");
  });

  it("keeps a mode's own hidden commands to that mode", () => {
    const refusals = (context: TerminalContext) => sky("sky refusals", context);
    expect(refusals(CONTEXT)[0]).toBe("refusals  0 of 6 lit");
    expect(refusals(EXPLORER)[0]).toBe("refusals  0 of 5 lit");
  });

  it("finds a group by a unique start, and explains a miss", () => {
    expect(sky("sky wayf", CONTEXT)[0]).toBe("wayfinding");
    expect(sky("sky nope", CONTEXT)).toEqual([
      '[ERROR] no group called "nope"',
      "groups: orientation, wayfinding, instruments, engineer, chatter, refusals, origin",
    ]);
    expect(sky("sky engineer", EXPLORER)[0]).toMatch(/no group called/);
  });

  it("includes what the shell declares, where it can be typed", () => {
    const wayfinding = (actions: TerminalContext["actions"]) =>
      sky("sky wayfinding", { ...CONTEXT, actions }).join("\n");
    expect(wayfinding(declared)).toContain("open the command palette");
    expect(wayfinding([])).not.toContain("palette");
  });
});

describe("cd and switch", () => {
  const ask = (input: string, context: TerminalContext = CONTEXT) =>
    runTerminalCommand(input, context);

  it.each(["recruiter", "explorer", "engineer"] as const)(
    "asks the shell to switch to %s, with either word",
    (target) => {
      const from = target === "recruiter" ? EXPLORER : RECRUITER;
      for (const word of ["cd", "switch", "CD", "Switch"]) {
        const result = ask(`${word} ${target}`, from);
        expect(result.switchMode, `${word} ${target}`).toBe(target);
        expect(result.lines).toEqual([`switching to ${target} mode.`]);
      }
      // The mode may be typed in any case.
      expect(ask(`cd ${target.toUpperCase()}`, from).switchMode).toBe(target);
    },
  );

  it("changes nothing when already there", () => {
    const result = ask("cd engineer", CONTEXT);
    expect(result.switchMode).toBeUndefined();
    expect(result.lines).toEqual(["already in engineer mode."]);
  });

  it.each([
    "cd",
    "switch",
    "cd ..",
    "cd /",
    "cd observer",
    "cd explorer now",
    "cd 42",
  ])(
    "answers %j with usage and the valid modes, and changes nothing",
    (input) => {
      for (const context of [RECRUITER, EXPLORER, CONTEXT]) {
        const result = ask(input, context);
        expect(result.switchMode, input).toBeUndefined();
        expect(result.lines).toHaveLength(1);
        expect(result.lines[0]).toMatch(/^\[ERROR\]/);
        expect(result.lines[0]).toContain("usage: cd <mode>");
        expect(result.lines[0]).toContain("recruiter | explorer | engineer");
      }
    },
  );

  it("is in every mode's help once, under cd, and not under its alias", () => {
    for (const context of [RECRUITER, EXPLORER, CONTEXT]) {
      const help = ask("help", context).lines.join("\n");
      expect(help.match(/\bcd <mode>/g)).toHaveLength(1);
      expect(help).not.toMatch(/^switch\b/m);
    }
  });
});

describe("dir", () => {
  it("is ls, in every mode, with the same output and the same limits", () => {
    for (const context of [RECRUITER, EXPLORER, CONTEXT]) {
      expect(runTerminalCommand("dir", context)).toEqual(
        runTerminalCommand("ls", context),
      );
      expect(runTerminalCommand("DIR", context)).toEqual(
        runTerminalCommand("ls", context),
      );
    }
    // Mode-aware visibility comes from the same registered commands.
    const fewer = { ...CONTEXT, commandIds: new Set(["lab.open"]) };
    expect(runTerminalCommand("dir", fewer).lines).toEqual(["lab"]);
    expect(runTerminalCommand("dir", fewer)).toEqual(
      runTerminalCommand("ls", fewer),
    );
  });

  it("is not listed in help separately", () => {
    expect(runTerminalCommand("help", CONTEXT).lines.join("\n")).not.toMatch(
      /\bdir\b/,
    );
  });
});

describe("numbers", () => {
  const reverse = (input: string, context: TerminalContext = CONTEXT) =>
    runTerminalCommand(input, context);

  it.each([
    ["123", "321"],
    ["42", "24"],
    ["1000", "0001"],
    ["0", "0"],
    ["007", "700"],
    ["9876543210", "0123456789"],
    ["  58  ", "85"],
  ])("returns %j as %s", (input, output) => {
    for (const context of [RECRUITER, EXPLORER, CONTEXT]) {
      expect(reverse(input, context).lines).toEqual([output]);
    }
  });

  it("does not run the old 42 easter egg", () => {
    expect(reverse("42").lines).not.toContain("the answer. not the question.");
    expect(reverse("42").lines).toEqual(["24"]);
  });

  it("keeps the Hitchhiker's reference under its own name", () => {
    expect(runTerminalCommand("answer", RECRUITER).lines).toEqual([
      "the answer. not the question.",
    ]);
  });

  it.each(["12 34", "-5", "3.14", "1e3", "12a", "a12", "٣٤", "+7", "0x1f"])(
    "leaves %j alone: only a bare run of digits is reversed",
    (input) => {
      const lines = reverse(input).lines;
      expect(lines).not.toEqual([[...input.trim()].reverse().join("")]);
      expect(lines[0]).toMatch(/unknown command/);
    },
  );
});
