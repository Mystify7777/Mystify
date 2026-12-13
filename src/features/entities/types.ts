import type { ObservatoryMode } from "@/lib/observatory-mode";

/** Canonical identity only. Behaviour, location and history live elsewhere. */
export interface Entity {
  readonly id: string;
  readonly name: string;
  readonly type: "KNIGHT" | "FAIRY" | (string & {});
}

/** How an entity may appear in a mode. Recruiter is never `organic`. */
export type EntityAvailability = "organic" | "easter-egg" | "none";

/** A real visitor or shell event. The runtime never invents these. */
export interface EntitySignal {
  /** e.g. "chaos-toggle", "terminal-invalid-command", "node-dwell". */
  readonly type: string;
  /** Milliseconds, same clock as the runtime. */
  readonly at: number;
  readonly detail?: Readonly<Record<string, unknown>>;
}

export interface TriggerContext {
  readonly now: number;
  readonly mode: ObservatoryMode;
  /** Recorded signals of a type inside the trailing window, newest included. */
  count(type: string, windowMs: number): number;
  last(type: string): EntitySignal | undefined;
}

export interface EntityTrigger {
  readonly id: string;
  /** Higher wins a collision. Ties go to registration order. */
  readonly priority: number;
  /** Base probability 0..1 once the trigger qualifies. */
  readonly chance: number;
  /** May start a cursor intervention (still limited to one per entity). */
  readonly intervenes: boolean;
  /** Pure: does this signal, given recent history, satisfy the trigger? */
  test(signal: EntitySignal, context: TriggerContext): boolean;
}

export interface InterventionSpec {
  readonly durationMs: readonly [min: number, max: number];
  /** Extra time the effect lasts after the entity has departed. */
  readonly tailMs: number;
  readonly message: string;
}

export interface EntityDefinition {
  readonly entity: Entity;
  readonly availability: Readonly<Record<ObservatoryMode, EntityAvailability>>;
  readonly visibleMs: readonly [min: number, max: number];
  readonly triggers: readonly EntityTrigger[];
  readonly intervention?: InterventionSpec;
}

export type DepartureReason = "elapsed" | "mode-change" | "dispose";

export type EntityEvent =
  | {
      type: "appeared";
      entity: Entity;
      triggerId: string;
      at: number;
      intervening: boolean;
    }
  | { type: "departed"; entity: Entity; at: number; reason: DepartureReason }
  | { type: "intervention-released"; entity: Entity; at: number }
  /** Emitted after a mode change or dispose has finished all cleanup. */
  | { type: "changed"; at: number };

export interface ActiveAppearance {
  readonly entity: Entity;
  /** "easter-egg" for a seven-click summon, otherwise a trigger id. */
  readonly triggerId: string;
  readonly startedAt: number;
  readonly departsAt: number;
}

export interface InterventionState {
  readonly entity: Entity;
  /** True while the entity is still on screen. */
  readonly entityVisible: boolean;
  /** Interaction returns at this time. */
  readonly releasesAt: number;
}

export interface EntitySnapshot {
  readonly active: ActiveAppearance | null;
  readonly intervention: InterventionState | null;
  /** Environmental reaction (tint, geometry pause) lasts until this time. */
  readonly lingering: { entity: Entity; until: number } | null;
  readonly appearances: number;
}

export type IgnoreReason =
  | "mode-unavailable"
  | "busy"
  | "cooldown"
  | "cap-reached"
  | "no-trigger"
  | "not-rolled"
  | "easter-egg-used"
  | "unknown-entity";

export interface SuppressedTrigger {
  readonly entityId: string;
  readonly triggerId: string;
}

export type EntityDecision =
  | {
      outcome: "appeared";
      entityId: string;
      triggerId: string;
      intervention: boolean;
      /** Qualifying triggers that lost the collision. Not deleted. */
      suppressed: readonly SuppressedTrigger[];
    }
  | {
      outcome: "ignored";
      reason: IgnoreReason;
      suppressed: readonly SuppressedTrigger[];
    };
