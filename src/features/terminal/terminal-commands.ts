import type { ObservatoryMode } from "@/lib/observatory-mode";

/** Everything a command may read, gathered fresh each time one runs. */
export interface TerminalContext {
  mode: ObservatoryMode;
  openWindows: readonly string[];
  notifications: number;
  log: readonly { at: string; text: string }[];
  projects: readonly { id: string; name: string; status: string }[];
  /** IDs of the commands currently registered with the shell. */
  commandIds: ReadonlySet<string>;
  online: boolean;
  secure: boolean;
}

export interface TerminalResult {
  lines: string[];
  clear?: boolean;
  /** A registered shell command to run, such as "lab.open". */
  execute?: string;
}

export const ERROR = "[ERROR]";
const DEFAULT_LOG_LINES = 10;
const MAX_LOG_LINES = 50;

const HELP = [
  "help              list commands",
  "status            mode, windows, notifications, connection",
  "log [n]           last n session events (default 10, max 50)",
  "projects          every project in the registry",
  "open <target>     open an app or a project (an app name or project id)",
  "clear             clear the screen",
];

const pad = (value: string, width: number) => value.padEnd(width, " ");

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

export function runTerminalCommand(
  input: string,
  context: TerminalContext,
): TerminalResult {
  const [name = "", ...args] = input.trim().split(/\s+/);

  switch (name.toLowerCase()) {
    case "":
      return { lines: [] };
    case "help":
      return { lines: HELP };
    case "clear":
      return { lines: [], clear: true };
    case "status":
      return {
        lines: [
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
        ],
      };
    case "log": {
      const requested =
        args[0] === undefined ? DEFAULT_LOG_LINES : Number(args[0]);
      if (!Number.isInteger(requested) || requested < 1) {
        return {
          lines: [`${ERROR} usage: log [n], where n is a whole number`],
        };
      }
      const lines = formatLog(context.log, Math.min(requested, MAX_LOG_LINES));
      return { lines: lines.length ? lines : ["no events recorded yet"] };
    }
    case "projects":
      return {
        lines: context.projects.map(
          (project) =>
            `${pad(project.id, 16)}${pad(project.name, 20)}${project.status}`,
        ),
      };
    case "open": {
      const target = args.join(" ").toLowerCase();
      if (!target) return { lines: [`${ERROR} usage: open <target>`] };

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
      return {
        lines: [
          `${ERROR} no app or project called "${target}"`,
          `apps: ${apps.join(", ") || "none"}. Run projects for project ids.`,
        ],
      };
    }
    default:
      return { lines: [`${ERROR} unknown command: ${name}. Try help.`] };
  }
}
