import type { ComponentType } from "react";
import type { CommandAction } from "@/components/shell/types";
import type { RegistryId } from "@/data/registry/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";

/**
 * The Observatory application contract (ADR-0001, issue #23).
 *
 * This file is types and constants only. It adds no runtime behavior and is
 * not wired into the shell yet; adoption is described in the ADR and happens in
 * #7/#8. Nothing here may import from a feature: the contract sits below apps.
 */

/**
 * Stable application identifiers.
 *
 * An ID is permanent once shipped: it is the window ID, the command namespace,
 * and the key under which the shell stores that app's launch intent. IDs are
 * lowercase kebab-case and never contain a dot (the dot separates the app
 * from the verb in command IDs).
 *
 * The list is closed and holds the applications the architecture has already
 * committed to. An ID here is RESERVED, not a claim that the app is built:
 * whether an app exists is decided only by whether a definition is registered
 * (see createAppRegistry). Launching a reserved ID with no registered app is
 * "unknown-app". Add a new ID only for a newly committed application.
 */
export const APP_IDS = [
  "projects",
  "profile",
  "lab",
  "certifications",
  "terminal",
  "engine-room",
  "discover",
  "journey",
  "trash",
  "assistant",
  "observatory-index",
] as const;

export type AppId = (typeof APP_IDS)[number];

/** The kinds of registry node an app can be pointed at. */
export type RegistryKind =
  | "project"
  | "constraint"
  | "tradeoff"
  | "observation"
  | "pattern"
  | "discovery";

/**
 * A reference to something in the registry. A target is a pointer, never a copy
 * of the data: the receiving app resolves it against the registry itself.
 * Carrying a target grants reachability only (Constitution Art. 47, 56); the
 * destination owns what the target means and what may be shown.
 */
export interface TraversalTarget {
  kind: RegistryKind;
  id: RegistryId;
}

/**
 * What an app was asked to show. Opaque to the shell beyond its shape.
 * Omitted target means "open at the app's own default view".
 */
export interface AppIntent {
  target?: TraversalTarget;
  /**
   * The app's own remembered view, such as a selected question. Only the app
   * reads it, and it must tolerate an id it no longer recognises. A launch that
   * names none keeps the one already stored.
   */
  view?: string;
}

/**
 * How much of the same underlying truth an app surfaces in a mode. This is
 * surfacing, not authority (Cross-Link Law 01): it never changes which data
 * exists or which traversals are legal. The shell reads only this coarse
 * label. An app keeps any finer table (Projects' MODE_DEPTH) to itself.
 */
export type AccessDepth = "summary" | "connected" | "anatomy";

/**
 * Which modes surface the app, and at what depth. A mode with an entry is
 * supported; a mode without one does not surface the app. Must not be empty.
 */
export type AppAccess = Readonly<Partial<Record<ObservatoryMode, AccessDepth>>>;

/** Access for apps shared unchanged across every mode (Master Context 3.7). */
export const SHARED_APP_ACCESS: AppAccess = {
  recruiter: "summary",
  explorer: "connected",
  engineer: "anatomy",
};

/** Maximum simultaneously open windows per mode (Master Context 3.5). */
export const MODE_WINDOW_LIMIT: Readonly<Record<ObservatoryMode, number>> = {
  recruiter: 2,
  explorer: 4,
  engineer: 4,
};

/**
 * The mode assumed while none is selected: the most bounded one. Matches the
 * existing fallback in features/projects/depth.ts.
 */
export const FALLBACK_MODE: ObservatoryMode = "recruiter";

/** Everything the shell hands to an app's component. */
export interface AppProps {
  /** What to show. Null until something has asked for a specific view. */
  intent: AppIntent | null;
  /** The effective mode (never null: FALLBACK_MODE applies). */
  mode: ObservatoryMode;
  /**
   * Ask the shell to change this app's own intent, for example the evolution
   * chain selecting another project. The shell owns the intent, so the
   * Recruiter cards and the app itself share one source.
   */
  navigate: (intent: AppIntent) => void;
  /**
   * The visitor has finished here and wants to go on: the shell closes this
   * app's window and opens the destination. Absent outside the shell.
   */
  leaveFor?: (destination: "projects" | "contact") => void;
}

/** What an app may use when contributing its own commands. */
export interface AppCommandContext {
  /** Open (or focus) this app, optionally pointed at something. */
  open: (intent?: AppIntent) => void;
}

export interface AppDefinition {
  readonly id: AppId;
  /** Window and dock title. */
  readonly title: string;
  /**
   * Window titles for modes that name this app differently, for apps whose
   * name is part of a mode's voice. A mode not listed here uses `title`. The
   * dock label stays `title`; use `appTitle` to resolve the title for a mode.
   */
  readonly titles?: Partial<Record<ObservatoryMode, string>>;
  /** One line shown under the "Open <title>" command in the palette. */
  readonly description: string;
  readonly keywords?: readonly string[];
  readonly access: AppAccess;
  /**
   * Registry kinds this app can render as a target. Omit when the app takes no
   * target. A launch carrying any other kind is rejected, not silently dropped.
   */
  readonly accepts?: readonly RegistryKind[];
  /** Pure presentation. Reads registry truth itself; owns no domain data. */
  readonly component: ComponentType<AppProps>;
  /**
   * Extra commands, beyond the derived "<id>.open". Every ID must start with
   * "<id>." and they exist only while this app has an open window.
   */
  readonly commands?: (context: AppCommandContext) => readonly CommandAction[];
}

/** Identity function: gives a definition literal full type checking. */
export function defineApp(definition: AppDefinition): AppDefinition {
  return definition;
}
