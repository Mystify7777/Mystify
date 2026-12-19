import type { CommandAction, ShellWindow } from "@/components/shell/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import {
  APP_IDS,
  FALLBACK_MODE,
  MODE_WINDOW_LIMIT,
  type AppDefinition,
  type AppId,
  type AppIntent,
  type TraversalTarget,
} from "@/components/shell/apps/contract";

export interface AppRegistry {
  all(): readonly AppDefinition[];
  get(id: string): AppDefinition | undefined;
  /** Apps the given mode surfaces, in registration order. */
  forMode(mode: ObservatoryMode | null): readonly AppDefinition[];
}

/** The title an app's window and commands carry in a mode. */
export function appTitle(
  app: Pick<AppDefinition, "title" | "titles">,
  mode: ObservatoryMode | null,
): string {
  return (mode && app.titles?.[mode]) || app.title;
}

export function effectiveMode(mode: ObservatoryMode | null): ObservatoryMode {
  return mode ?? FALLBACK_MODE;
}

export function surfacesIn(
  app: AppDefinition,
  mode: ObservatoryMode | null,
): boolean {
  return app.access[effectiveMode(mode)] !== undefined;
}

/**
 * The whole registration mechanism: a static list, validated once. Throws on a
 * malformed definition so a bad registration fails at module load and in tests,
 * never silently at click time.
 */
export function createAppRegistry(
  definitions: readonly AppDefinition[],
): AppRegistry {
  const byId = new Map<string, AppDefinition>();

  for (const app of definitions) {
    if (!(APP_IDS as readonly string[]).includes(app.id)) {
      throw new Error(`App "${app.id}" is not a declared app ID.`);
    }
    if (byId.has(app.id)) {
      throw new Error(`App "${app.id}" is registered more than once.`);
    }
    if (app.title.trim() === "") {
      throw new Error(`App "${app.id}" needs a title.`);
    }
    for (const [titledMode, title] of Object.entries(app.titles ?? {})) {
      if (title.trim() === "") {
        throw new Error(`App "${app.id}" has an empty ${titledMode} title.`);
      }
    }
    if (Object.values(app.access).every((depth) => depth === undefined)) {
      throw new Error(`App "${app.id}" must support at least one mode.`);
    }
    byId.set(app.id, app);
  }

  const list = [...byId.values()];

  return {
    all: () => list,
    get: (id) => byId.get(id),
    forMode: (mode) => list.filter((app) => surfacesIn(app, mode)),
  };
}

export interface LaunchRequest {
  appId: string;
  /** Omitted: open at the app's default view and keep any existing intent. */
  intent?: AppIntent;
}

/**
 * A minimized window is still an open window: the store keeps `isOpen: true`
 * and sets `isMinimized`, and it stays in the dock. So it counts toward the
 * window budget, and launching its app restores it instead of adding one.
 */
export type LaunchWindow = Pick<ShellWindow, "id" | "isOpen" | "isMinimized">;

export interface LaunchState {
  mode: ObservatoryMode | null;
  windows: readonly LaunchWindow[];
}

/**
 * What the shell should do to the window. `open` adds one; `restore` brings a
 * minimized one back; `focus` raises one that is already showing.
 */
export type WindowAction = "open" | "restore" | "focus";

export type LaunchPlan =
  | {
      kind: "launch";
      windowAction: WindowAction;
      window: { id: AppId; title: string; appId: AppId };
      /** Undefined means leave the app's current intent untouched. */
      intent: AppIntent | undefined;
    }
  | { kind: "unknown-app"; appId: string }
  /**
   * The mode does not surface this app. This is a statement about surfacing in
   * `mode` only, never about whether the traversal is legal (Cross-Link Law 01).
   */
  | { kind: "not-surfaced"; appId: AppId; mode: ObservatoryMode }
  | { kind: "unsupported-target"; appId: AppId; target: TraversalTarget }
  | {
      kind: "window-limit";
      appId: AppId;
      limit: number;
      open: readonly string[];
    };

/**
 * Decide what opening an app should do, without doing it. Pure: the shell
 * store applies the plan, so the rules live in one testable place and the
 * store stays a dumb holder of window state.
 *
 * Order matters and is fixed: the app must exist, the mode must surface it,
 * the target must be one it renders, and only then does the window budget
 * apply. Every open window counts, minimized ones included. Launching an app
 * that already has a window never counts against the budget, because it adds
 * none: a minimized window is restored, a showing one is focused.
 */
export function planLaunch(
  registry: AppRegistry,
  state: LaunchState,
  request: LaunchRequest,
): LaunchPlan {
  const app = registry.get(request.appId);
  if (!app) return { kind: "unknown-app", appId: request.appId };

  const mode = effectiveMode(state.mode);
  if (!surfacesIn(app, mode)) {
    return { kind: "not-surfaced", appId: app.id, mode };
  }

  const target = request.intent?.target;
  if (target && !app.accepts?.includes(target.kind)) {
    return { kind: "unsupported-target", appId: app.id, target };
  }

  const open = state.windows.filter((window) => window.isOpen);
  const existing = open.find((window) => window.id === app.id);
  const limit = MODE_WINDOW_LIMIT[mode];
  if (!existing && open.length >= limit) {
    return {
      kind: "window-limit",
      appId: app.id,
      limit,
      open: open.map((window) => window.id),
    };
  }

  return {
    kind: "launch",
    windowAction: !existing
      ? "open"
      : existing.isMinimized
        ? "restore"
        : "focus",
    window: { id: app.id, title: appTitle(app, state.mode), appId: app.id },
    intent: request.intent,
  };
}

export interface BuildCommandsOptions {
  mode: ObservatoryMode | null;
  /** Whether the app currently has an open window. */
  isOpen: boolean;
  open: (intent?: AppIntent) => void;
}

/**
 * Commands an app contributes right now. Empty when the mode does not surface
 * the app, so the palette never lists what the visitor cannot reach. The
 * derived "<id>.open" is always present when surfaced; the app's own commands
 * appear only while its window is open.
 */
export function buildAppCommands(
  app: AppDefinition,
  { mode, isOpen, open }: BuildCommandsOptions,
): CommandAction[] {
  if (!surfacesIn(app, mode)) return [];

  const opener: CommandAction = {
    id: `${app.id}.open`,
    label: `Open ${appTitle(app, mode)}`,
    description: app.description,
    keywords: [app.id, ...(app.keywords ?? [])],
    execute: () => open(),
  };
  if (!isOpen || !app.commands) return [opener];

  const own = app.commands({ open });
  const prefix = `${app.id}.`;
  for (const command of own) {
    if (
      !command.id.startsWith(prefix) ||
      command.id.length === prefix.length ||
      command.id === opener.id
    ) {
      throw new Error(
        `Command "${command.id}" must be "${app.id}.<verb>" and not "${opener.id}".`,
      );
    }
  }
  return [opener, ...own];
}

export type AppStateKind = "empty" | "not-found" | "unavailable";

export interface AppStateNotice {
  kind: AppStateKind;
  message: string;
}

/**
 * The one wording for the three states every app can be in besides showing
 * content. `subject` is the singular noun the app deals in ("project"). The
 * first two sentences are exactly what the Projects App already says, so
 * adopting this changes no copy.
 *
 * Rendering rule (design system): neutral muted text, amber if emphasis is
 * needed. Never red; red is reserved for terminal [ERROR] output.
 */
export function describeAppState(
  kind: AppStateKind,
  subject: string,
): AppStateNotice {
  switch (kind) {
    case "empty":
      return { kind, message: `No ${subject} selected.` };
    case "not-found":
      return { kind, message: `This ${subject} is not in the registry.` };
    case "unavailable":
      return {
        kind,
        message: `This ${subject} view could not be displayed. The rest of the Observatory is unaffected.`,
      };
  }
}
