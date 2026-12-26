import type { TerminalBinding } from "@/components/shell/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import {
  DECLARED_GROUP,
  lookAtSky,
  type SkyEntry,
  type SkyGroupId,
} from "./sky";

/** Everything a command may read, gathered fresh each time one runs. */
export interface TerminalContext {
  mode: ObservatoryMode;
  openWindows: readonly string[];
  /** Every window the shell knows, with where it stands. */
  windowStates: readonly { title: string; state: string }[];
  notifications: number;
  log: readonly { at: string; text: string }[];
  projects: readonly {
    id: string;
    name: string;
    status: string;
    summary: string;
    technologies: readonly string[];
  }[];
  /** The featured projects, in the order Recruiter presents them. */
  featured: readonly string[];
  /** IDs of the commands currently registered with the shell. */
  commandIds: ReadonlySet<string>;
  /** Registered shell commands that declare how to type them. */
  actions: readonly TerminalAction[];
  online: boolean;
  secure: boolean;
  now: Date;
  /** Whole seconds since this page loaded. */
  secondsSinceLoad: number;
  /** What was typed in this terminal, oldest first, this command included. */
  history: readonly string[];
  version: string;
  visitor: { name: string; role: string };
  registryCounts: Readonly<Record<string, number>>;
  chaos: readonly { label: string; off: boolean }[];
  /** What this site keeps in the browser: key and size in characters. */
  storage: readonly { key: string; size: number }[];
  environment: {
    viewport: string;
    reducedMotion: boolean;
    language: string;
    pixelRatio: number;
  };
}

/** A shell command the Terminal can run by name. It runs the shell's own callback. */
export interface TerminalAction {
  id: string;
  binding: TerminalBinding;
  unavailable?: "locked" | "disabled";
}

export interface TerminalResult {
  lines: string[];
  clear?: boolean;
  /**
   * Switch the shell to this mode. The Terminal app applies it through the
   * shell's own mode action, the one the mode switcher uses, so there is no
   * second place a mode is kept.
   */
  switchMode?: ObservatoryMode;
  /** A registered shell command to run, such as "lab.open". */
  execute?: string;
}

export const ERROR = "[ERROR]";
const DEFAULT_LOG_LINES = 10;
const MAX_LOG_LINES = 50;

type Run = (args: string[], context: TerminalContext) => TerminalResult;

interface Command {
  run: Run;
  /**
   * Modes that can run it, and that `help` lists it in. Omitted: every mode.
   * Checked when the command runs, against the mode the shell is in then, so
   * a restricted command is simply unknown anywhere else.
   */
  modes?: readonly ObservatoryMode[];
  /** One line for `help`. Omitted: the command is not listed. */
  help?: [usage: string, description: string];
  /** Under which heading `help` lists it. */
  group?: "engineer";
  /** Its group on the sky chart (see sky.ts). Every command has one. */
  sky?: SkyGroupId;
  /** Other words that run it. Not listed. */
  aliases?: readonly string[];
}

const pad = (value: string, width: number) => value.padEnd(width, " ");
const say = (...lines: string[]): TerminalResult => ({ lines });
const clock = (date: Date) => date.toTimeString().slice(0, 8);
const duration = (total: number) =>
  [total / 3600, (total / 60) % 60, total % 60]
    .map((part) => String(Math.floor(part)).padStart(2, "0"))
    .join(":");
/** The Explorer voice: HH:MM:SS  [tag]  message, always lowercase. */
const signal = (context: TerminalContext, tag: string, message: string) =>
  say(`${clock(context.now)}  [${tag}]  ${message}`);

/** App names that `open` can reach: every "<app>.open" except this one. */
function appTargets(ids: ReadonlySet<string>) {
  return [...ids]
    .filter((id) => /^[a-z-]+\.open$/.test(id) && id !== "terminal.open")
    .map((id) => id.slice(0, -".open".length))
    .sort();
}

export function formatLog(
  entries: readonly { at: string; text: string }[],
  count: number,
) {
  return entries.slice(-count).map((entry) => `[${entry.at}] ${entry.text}`);
}

const EXPLORER = ["explorer"] as const;
const ENGINEER = ["engineer"] as const;
/**
 * Recruiter's Terminal is a short, guided one: navigation, projects and search.
 * Anything that reads the running session (status, log, history) or is only a
 * convenience (date, version, echo) starts at Explorer.
 */
const EXPLORING = ["explorer", "engineer"] as const;

/**
 * Do Not Change. You may add your own identity content to the portfolio, but this is the author's
 * identity.
 * Who made this. Kept apart from the Recruiter identity content on purpose:
 * that describes the portfolio's subject and may be edited, this records the
 * project's author.
 */
const CREATOR = { name: "Aryan Kumar", github: "Mystify7777" } as const;
const CREATOR_LINES = [
  CREATOR.name,
  `github: ${CREATOR.github}`,
  `https://github.com/${CREATOR.github}`,
];

/** The modes `cd` and `switch` can reach, in the order the switcher lists them. */
const MODE_NAMES: readonly ObservatoryMode[] = [
  "recruiter",
  "explorer",
  "engineer",
];

/** `cd <mode>` and `switch <mode>`: a real mode change, not a directory change. */
function changeMode(args: string[], context: TerminalContext): TerminalResult {
  const usage = `usage: cd <mode>   (${MODE_NAMES.join(" | ")})`;
  if (args.length === 0) return say(`${ERROR} missing mode. ${usage}`);
  const asked = args[0].toLowerCase();
  const target = MODE_NAMES.find((mode) => mode === asked);
  if (args.length > 1 || !target) {
    return say(`${ERROR} unknown mode: ${args.join(" ")}. ${usage}`);
  }
  if (target === context.mode) return say(`already in ${target} mode.`);
  return { lines: [`switching to ${target} mode.`], switchMode: target };
}

const inMode = (command: Command, mode: ObservatoryMode) =>
  !command.modes || command.modes.includes(mode);

const projectLine = (project: { id: string; name: string; status: string }) =>
  `${pad(project.id, 16)}${pad(project.name, 20)}${project.status}`;

/** Which part of a project matched a search, or null when none did. */
function matchOf(
  project: TerminalContext["projects"][number],
  words: readonly string[],
) {
  const fields: [string, string][] = [
    ["name", `${project.id} ${project.name}`],
    ["summary", project.summary],
    ["technology", project.technologies.join(" ")],
  ];
  const all = fields
    .map(([, text]) => text)
    .join(" ")
    .toLowerCase();
  if (!words.every((word) => all.includes(word))) return null;
  const first = fields.find(([, text]) =>
    words.some((word) => text.toLowerCase().includes(word)),
  );
  return first?.[0] ?? null;
}

const COMMANDS: Record<string, Command> = {
  // Everyone ------------------------------------------------------------
  help: {
    sky: "orientation",
    run: (_args, context) => {
      const here = listed().filter(([, command]) =>
        inMode(command, context.mode),
      );
      const engineer = here.filter(
        ([, command]) => command.group === "engineer",
      );
      return say(
        ...here
          .filter(([, command]) => !command.group)
          .map(([, command]) => helpLine(command)),
        ...declaredHelp(context),
        ...(engineer.length
          ? ["", "engineer tools", ...engineer.map(([, c]) => helpLine(c))]
          : []),
        // A clue in plain sight, for those who read to the end.
        ...(context.mode !== "recruiter"
          ? ["", "not everything is listed. look up."]
          : []),
      );
    },
    help: ["help", "list commands"],
  },
  clear: {
    sky: "orientation",
    run: () => ({ lines: [], clear: true }),
    help: ["clear", "clear the screen"],
  },
  status: {
    sky: "instruments",
    modes: EXPLORING,
    run: (_args, context) =>
      say(
        `${pad("mode", 14)}${context.mode}`,
        `${pad("windows", 14)}${
          context.openWindows.length
            ? `${context.openWindows.length} open (${context.openWindows.join(", ")})`
            : "none open"
        }`,
        `${pad("notifications", 14)}${context.notifications}`,
        `${pad("connection", 14)}${context.online ? "online" : "offline"}, ${
          context.secure ? "HTTPS" : "not encrypted"
        }`,
      ),
    help: ["status", "mode, windows, notifications, connection"],
  },
  log: {
    sky: "instruments",
    modes: EXPLORING,
    run: (args, context) => {
      const requested =
        args[0] === undefined ? DEFAULT_LOG_LINES : Number(args[0]);
      if (!Number.isInteger(requested) || requested < 1) {
        return say(`${ERROR} usage: log [n], where n is a whole number`);
      }
      const lines = formatLog(context.log, Math.min(requested, MAX_LOG_LINES));
      return say(...(lines.length ? lines : ["no events recorded yet"]));
    },
    help: ["log [n]", "last n session events (default 10, max 50)"],
  },
  projects: {
    sky: "wayfinding",
    run: (_args, context) => {
      // Recruiter sees the featured work, in the order it is presented there.
      if (context.mode === "recruiter") {
        const featured = context.featured.flatMap((id) => {
          const project = context.projects.find((item) => item.id === id);
          return project ? [project] : [];
        });
        return say(
          ...featured.map(projectLine),
          "",
          "featured work. search <term> finds the rest.",
        );
      }
      return say(...context.projects.map(projectLine));
    },
    help: [
      "projects",
      "featured projects (Recruiter) or every project in the registry",
    ],
  },
  search: {
    sky: "wayfinding",
    run: (args, context) => {
      const words = args.join(" ").toLowerCase().split(/\s+/).filter(Boolean);
      if (words.length === 0) return say(`${ERROR} usage: search <term>`);
      const hits = context.projects.flatMap((project) => {
        const matched = matchOf(project, words);
        return matched ? [{ project, matched }] : [];
      });
      if (hits.length === 0) {
        return say(`no projects match "${args.join(" ")}"`);
      }
      // Recruiter gets the short answer; the other modes also see why it matched.
      return say(
        ...hits.map(({ project, matched }) =>
          context.mode === "recruiter"
            ? projectLine(project)
            : `${projectLine(project)}  matched ${matched}`,
        ),
      );
    },
    help: ["search <term>", "find projects by name, summary or technology"],
  },
  open: {
    sky: "wayfinding",
    run: (args, context) => {
      const target = args.join(" ").toLowerCase();
      if (!target) return say(`${ERROR} usage: open <target>`);

      const project = context.projects.find(
        (item) =>
          item.id.toLowerCase() === target ||
          item.name.toLowerCase() === target,
      );
      const candidates = [
        `${target}.open`,
        ...(project ? [`projects.open.${project.id}`] : []),
      ];
      const id = candidates.find(
        (candidate) =>
          context.commandIds.has(candidate) && candidate !== "terminal.open",
      );
      if (id) return { lines: [`opening ${target}`], execute: id };

      const apps = appTargets(context.commandIds);
      return say(
        `${ERROR} no app or project called "${target}"`,
        `apps: ${apps.join(", ") || "none"}. Run projects for project ids.`,
      );
    },
    help: [
      "open <target>",
      "open an app or a project (an app name or project id)",
    ],
  },
  ls: {
    sky: "wayfinding",
    // `dir` is the same command, so it can never list something different.
    aliases: ["dir"],
    run: (_args, context) =>
      say(appTargets(context.commandIds).join("  ") || "no apps registered"),
    help: ["ls", "the apps open can reach"],
  },
  whoami: {
    sky: "orientation",
    modes: EXPLORING,
    run: (_args, context) => say(`visitor (${context.mode} perspective)`),
    help: ["whoami", "your perspective, as the shell sees it"],
  },
  about: {
    sky: "orientation",
    run: (_args, context) =>
      say(`${context.visitor.name} · ${context.visitor.role}`),
    help: ["about", "whose portfolio this is"],
  },
  date: {
    sky: "orientation",
    modes: EXPLORING,
    run: (_args, context) => say(context.now.toString()),
    help: ["date", "your local date and time"],
  },
  session: {
    sky: "orientation",
    modes: EXPLORING,
    run: (_args, context) =>
      say(`${pad("session", 10)}${duration(context.secondsSinceLoad)}`),
    help: ["session", "time since this page loaded"],
  },
  history: {
    sky: "instruments",
    modes: EXPLORING,
    run: (_args, context) =>
      say(
        ...context.history.map(
          (entry, index) => `${String(index + 1).padStart(3, " ")}  ${entry}`,
        ),
      ),
    help: ["history", "what you have typed here"],
  },
  version: {
    sky: "orientation",
    modes: EXPLORING,
    run: (_args, context) => say(`Mystify Observatory v${context.version}`),
    help: ["version", "the portfolio version"],
  },
  echo: {
    sky: "instruments",
    modes: EXPLORING,
    run: (args) => say(args.join(" ")),
    help: ["echo <text>", "print text back"],
  },

  // The chart of every command. Not listed: `help` hints at it. -----------
  sky: {
    modes: EXPLORING,
    aliases: ["stars", "look"],
    run: (args, context) => {
      // "look up" reads as one phrase; the chart takes only a group after it.
      const words = args[0]?.toLowerCase() === "up" ? args.slice(1) : args;
      const tried = new Set(
        context.history.map((line) =>
          line.trim().split(/\s+/)[0].toLowerCase(),
        ),
      );
      const result = lookAtSky(words, skyEntries(context), tried);
      return "lines" in result
        ? say(...result.lines)
        : say(
            `${ERROR} no group called "${result.unknown}"`,
            `groups: ${result.groups.join(", ")}`,
          );
    },
  },

  // Easter eggs, every mode. Not listed. -----------------------------------
  sudo: {
    sky: "refusals",
    run: () => say("nice try. there is no root here, only a portfolio."),
  },
  rm: {
    sky: "refusals",
    run: () => say("refusing. nothing here is yours to delete, or mine."),
  },
  exit: {
    sky: "refusals",
    run: () => say("there is nowhere else to go. close the window."),
  },
  quit: {
    sky: "refusals",
    run: () => say("there is nowhere else to go. close the window."),
  },
  hello: { sky: "chatter", run: () => say("hello, observer.") },
  hi: { sky: "chatter", run: () => say("hello, observer.") },
  cd: {
    sky: "wayfinding",
    aliases: ["switch"],
    run: changeMode,
    help: ["cd <mode>", "switch to recruiter, explorer or engineer"],
  },
  ping: { sky: "chatter", run: () => say("pong.") },
  vim: {
    sky: "refusals",
    run: () => say("one does not simply leave vim. you didn't enter it."),
  },
  // The author. Not listed in help, and the same in every mode.
  creator: { sky: "origin", run: () => say(...CREATOR_LINES) },
  progenitor: { sky: "origin", run: () => say(...CREATOR_LINES) },
  coffee: {
    sky: "chatter",
    run: () => say("418: i'm a portfolio, not a teapot."),
  },
  // A bare number is reversed (see runTerminalCommand), so "42" no longer
  // reaches this; the reference lives on under its own name.
  answer: {
    sky: "chatter",
    run: () => say("the answer. not the question."),
  },

  // Explorer: the observatory speaks. Not listed. -------------------------
  who: {
    sky: "questions",
    modes: EXPLORER,
    run: (_args, context) =>
      signal(context, "observer", "an observer, looking closer."),
  },
  what: {
    sky: "questions",
    modes: EXPLORER,
    run: (_args, context) =>
      signal(
        context,
        "discovery",
        `a portfolio, observed. ${context.projects.length} projects are kept here.`,
      ),
  },
  when: {
    sky: "questions",
    modes: EXPLORER,
    run: (_args, context) =>
      signal(
        context,
        "session",
        `you arrived ${duration(context.secondsSinceLoad)} ago.`,
      ),
  },
  why: {
    sky: "questions",
    modes: EXPLORER,
    run: (_args, context) =>
      signal(
        context,
        "observer",
        "so the work can be explored, not only listed.",
      ),
  },
  trace: {
    sky: "questions",
    modes: EXPLORER,
    run: (_args, context) =>
      signal(
        context,
        "entity",
        "nothing to trace. no entity has been recorded.",
      ),
  },
  where: {
    sky: "questions",
    modes: EXPLORER,
    run: (_args, context) => {
      if (context.openWindows.includes("Projects")) {
        return signal(
          context,
          "discovery",
          "you are already looking at the answer.",
        );
      }
      const near = context.openWindows[context.openWindows.length - 1];
      return signal(
        context,
        "discovery",
        near
          ? `you are near ${near.toLowerCase()}.`
          : "somewhere the light arrives slowly.",
      );
    },
  },

  // Engineer: real readings of this browser session. ------------------------
  windows: {
    sky: "engineer",
    modes: ENGINEER,
    group: "engineer",
    help: ["windows", "every window and where it stands"],
    run: (_args, context) =>
      say(
        ...(context.windowStates.length
          ? context.windowStates.map(
              (item) => `${pad(item.title, 18)}${item.state}`,
            )
          : ["no windows"]),
      ),
  },
  chaos: {
    sky: "engineer",
    modes: ENGINEER,
    group: "engineer",
    help: ["chaos", "which interface components are on or off"],
    run: (_args, context) =>
      say(
        ...context.chaos.map(
          (item) => `${pad(item.label, 24)}${item.off ? "off" : "on"}`,
        ),
      ),
  },
  registry: {
    sky: "engineer",
    modes: ENGINEER,
    group: "engineer",
    help: ["registry", "record counts in the registry"],
    run: (_args, context) =>
      say(
        ...Object.entries(context.registryCounts).map(
          ([kind, count]) => `${pad(kind, 14)}${count}`,
        ),
      ),
  },
  env: {
    sky: "engineer",
    modes: ENGINEER,
    group: "engineer",
    help: ["env", "viewport, motion preference, language"],
    run: (_args, context) =>
      say(
        `${pad("viewport", 14)}${context.environment.viewport}`,
        `${pad("pixel ratio", 14)}${context.environment.pixelRatio}`,
        `${pad("motion", 14)}${context.environment.reducedMotion ? "reduced" : "standard"}`,
        `${pad("language", 14)}${context.environment.language}`,
      ),
  },
  storage: {
    sky: "engineer",
    modes: ENGINEER,
    group: "engineer",
    help: ["storage", "what this site keeps in your browser"],
    run: (_args, context) =>
      say(
        ...(context.storage.length
          ? context.storage.map(
              (item) => `${pad(item.key, 40)}${item.size} chars`,
            )
          : ["nothing stored"]),
      ),
  },
  commands: {
    sky: "engineer",
    modes: ENGINEER,
    group: "engineer",
    help: ["commands", "shell commands currently registered"],
    run: (_args, context) =>
      say(
        `${context.commandIds.size} registered`,
        ...[...context.commandIds].sort(),
      ),
  },
  stop: { sky: "refusals", modes: ENGINEER, run: () => say("stop.") },
};

function skyEntries(context: TerminalContext): SkyEntry[] {
  const built = Object.entries(COMMANDS).flatMap(([name, command]) =>
    command.sky && inMode(command, context.mode)
      ? [{ name, group: command.sky, help: command.help }]
      : [],
  );
  const declared = context.actions.flatMap(({ binding }) =>
    DECLARED_GROUP[binding.name] && reachable(context, binding.name).length
      ? [binding.name]
      : [],
  );
  return [
    ...built,
    ...[...new Set(declared)].map((name) => {
      const { binding } = context.actions.find(
        (item) => item.binding.name === name,
      )!;
      return {
        name,
        group: DECLARED_GROUP[name],
        help: [binding.usage, binding.description] as [string, string],
      };
    }),
  ];
}

/** Built-ins with no place on the sky chart. Only the chart itself belongs here. */
export const untaggedBuiltIns = () =>
  Object.entries(COMMANDS)
    .filter(([, command]) => !command.sky)
    .map(([name]) => name);

function listed() {
  return Object.entries(COMMANDS).filter(([, command]) => command.help);
}

function helpLine(command: Command) {
  const [usage, description] = command.help ?? ["", ""];
  return `${pad(usage, 18)}${description}`;
}

/** Actions the shell declares, reachable in this mode, one `help` line per name. */
function reachable(context: TerminalContext, word: string) {
  return context.actions.filter(
    ({ binding }) =>
      (binding.name === word || binding.aliases?.includes(word)) &&
      (!binding.modes || binding.modes.includes(context.mode)),
  );
}

function declaredHelp(context: TerminalContext) {
  const byName = new Map<string, TerminalBinding>();
  for (const { binding } of context.actions) {
    if (reachable(context, binding.name).length && !byName.has(binding.name)) {
      byName.set(binding.name, binding);
    }
  }
  return [...byName.values()].map(
    (binding) => `${pad(binding.usage, 18)}${binding.description}`,
  );
}

/** True when a typed word already belongs to a built-in command. */
export const isBuiltInCommand = (name: string) =>
  findBuiltIn(name.toLowerCase()) !== undefined;

function runDeclared(
  matches: readonly TerminalAction[],
  args: string[],
): TerminalResult {
  const first = matches[0].binding;
  let chosen: TerminalAction | undefined = matches[0];
  if (matches.some((item) => item.binding.arguments)) {
    const wanted = args.join(" ").toLowerCase();
    if (!wanted) return say(`${ERROR} usage: ${first.usage}`);
    chosen = matches.find((item) => item.binding.arguments?.includes(wanted));
    if (!chosen) {
      const names = matches.flatMap(
        (item) => item.binding.arguments?.[0] ?? [],
      );
      return say(
        `${ERROR} no "${wanted}" for ${first.name}`,
        `${first.name}: ${names.join(", ")}`,
      );
    }
  } else if (args.length) {
    return say(`${ERROR} usage: ${first.usage}`);
  }
  if (chosen.unavailable) {
    return say(`${ERROR} ${first.name} is not available right now`);
  }
  return { lines: [chosen.binding.description], execute: chosen.id };
}

function findBuiltIn(word: string): Command | undefined {
  if (Object.prototype.hasOwnProperty.call(COMMANDS, word))
    return COMMANDS[word];
  return Object.values(COMMANDS).find((command) =>
    command.aliases?.includes(word),
  );
}

export function runTerminalCommand(
  input: string,
  context: TerminalContext,
): TerminalResult {
  const [name = "", ...args] = input.trim().split(/\s+/);
  if (!name) return { lines: [] };

  // A line that is only digits comes back reversed, zeros kept: 1000 → 0001.
  // It is checked before any command, so no command can claim a bare number.
  if (args.length === 0 && /^[0-9]+$/.test(name)) {
    return say([...name].reverse().join(""));
  }

  const key = name.toLowerCase();
  const command = findBuiltIn(key);
  // A command from another mode's tier is simply not a command here.
  if (command && (!command.modes || command.modes.includes(context.mode))) {
    return command.run(args, context);
  }
  const declared = reachable(context, key);
  if (declared.length) return runDeclared(declared, args);
  return say(`${ERROR} unknown command: ${name}. Try help.`);
}
