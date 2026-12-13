import type { ObservatoryMode } from "@/lib/observatory-mode";
import type {
  ActiveAppearance,
  DepartureReason,
  Entity,
  EntityDecision,
  EntityDefinition,
  EntityEvent,
  EntitySignal,
  EntitySnapshot,
  IgnoreReason,
  SuppressedTrigger,
  TriggerContext,
} from "./types";

/** Minimum time between two appearances (start to start). */
export const MIN_GAP_MS = 4 * 60_000;
/** Environmental reactions fade over this long after departure. */
export const REACTION_DECAY_MS = 600;
const SIGNAL_WINDOW_MS = 5 * 60_000;
const SIGNAL_LIMIT = 200;
export const ORDINARY_MESSAGES = [
  "the system noticed.",
  "something was here.",
] as const;
export const STOP_MESSAGE = "stop.";

/** Session cap on appearances. A ceiling, never a target. */
export function appearanceCap(visit: number): number {
  if (visit <= 1) return 2;
  if (visit <= 3) return 3;
  return 4;
}

/**
 * Multiplier on every trigger's chance. 1 through visit 5, then it declines
 * with familiarity: each extra visit multiplies it by 0.85, never below 25%.
 */
export function familiarity(visit: number): number {
  if (visit <= 5) return 1;
  return Math.max(0.25, Math.pow(0.85, visit - 5));
}

export interface EntityRuntimeOptions {
  readonly definitions: readonly EntityDefinition[];
  readonly mode: ObservatoryMode;
  /** 1-based visit number. Supplied by the caller; see visit-count.ts. */
  readonly visit: number;
  readonly random?: () => number;
  /** Status-bar line. Wired to the shared session log by the hook. */
  readonly announce?: (message: string) => void;
}

const between = (range: readonly [number, number], random: () => number) =>
  range[0] + (range[1] - range[0]) * random();

/**
 * Shared entity lifecycle and trigger coordination. Pure with an injected
 * clock: callers pass `now` on every call and use `nextDeadline()` to know
 * when to call `advance()`. Entity packages supply definitions; they do not
 * run their own gating.
 */
export class EntityRuntime {
  private readonly definitions: readonly EntityDefinition[];
  private readonly random: () => number;
  private readonly announce: (message: string) => void;
  private readonly visit: number;
  private mode: ObservatoryMode;
  private signals: EntitySignal[] = [];
  private active: ActiveAppearance | null = null;
  private interventionUntil: number | null = null;
  private lingering: { entity: Entity; until: number } | null = null;
  private tail: { entity: Entity; releasesAt: number } | null = null;
  private lastAppearanceAt: number | null = null;
  private organicAppearances = 0;
  private appearanceCount = 0;
  private readonly intervened = new Set<string>();
  private recruiterEggUsed = false;
  private readonly listeners = new Set<(event: EntityEvent) => void>();

  constructor(options: EntityRuntimeOptions) {
    this.definitions = options.definitions;
    this.mode = options.mode;
    this.visit = Math.max(1, Math.floor(options.visit) || 1);
    this.random = options.random ?? Math.random;
    this.announce = options.announce ?? (() => undefined);
  }

  subscribe(listener: (event: EntityEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  snapshot(): EntitySnapshot {
    const active = this.active;
    let intervention: EntitySnapshot["intervention"] = null;
    if (active && this.interventionUntil !== null) {
      intervention = {
        entity: active.entity,
        entityVisible: true,
        releasesAt: this.interventionUntil,
      };
    } else if (this.tail) {
      intervention = {
        entity: this.tail.entity,
        entityVisible: false,
        releasesAt: this.tail.releasesAt,
      };
    }
    return {
      active,
      intervention,
      lingering: this.lingering,
      appearances: this.appearanceCount,
    };
  }

  /** The next time `advance` has work to do, or null if idle. */
  nextDeadline(): number | null {
    const times: number[] = [];
    if (this.active) times.push(this.active.departsAt);
    if (this.lingering) times.push(this.lingering.until);
    if (this.tail) times.push(this.tail.releasesAt);
    return times.length > 0 ? Math.min(...times) : null;
  }

  /** Move the lifecycle forward to `now`: departures, releases, fades. */
  advance(now: number): void {
    if (this.active && now >= this.active.departsAt) {
      this.depart(this.active.departsAt, "elapsed");
    }
    if (this.tail && now >= this.tail.releasesAt) {
      const { entity, releasesAt } = this.tail;
      this.tail = null;
      this.emit({ type: "intervention-released", entity, at: releasesAt });
    }
    if (this.lingering && now >= this.lingering.until) this.lingering = null;
  }

  /** Mode changes end any entity and effect immediately. */
  setMode(mode: ObservatoryMode, now: number): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.clear(now, "mode-change");
    // After the full cleanup, so subscribers never read a half-cleared state.
    this.emit({ type: "changed", at: now });
  }

  /** Unmount cleanup. Leaves nothing active or pending. */
  dispose(now: number): void {
    this.clear(now, "dispose");
    this.emit({ type: "changed", at: now });
    this.listeners.clear();
  }

  /**
   * Record a real signal and, if gates allow, start an appearance. Signals are
   * kept even when a gate refuses them, so later triggers still see them.
   */
  report(signal: EntitySignal): EntityDecision {
    this.record(signal);
    this.advance(signal.at);

    const eligible = this.definitions.filter(
      (def) => this.availabilityOf(def) === "organic",
    );
    if (eligible.length === 0) return this.ignored("mode-unavailable");
    if (this.active || this.tail) return this.ignored("busy");
    if (
      this.lastAppearanceAt !== null &&
      signal.at - this.lastAppearanceAt < MIN_GAP_MS
    ) {
      return this.ignored("cooldown");
    }
    if (this.organicAppearances >= appearanceCap(this.visit)) {
      return this.ignored("cap-reached");
    }

    const context = this.contextFor(signal.at);
    const candidates = eligible
      .flatMap((def, defIndex) =>
        def.triggers.map((trigger, triggerIndex) => ({
          def,
          trigger,
          order: defIndex * 1000 + triggerIndex,
        })),
      )
      .filter(({ trigger }) => trigger.test(signal, context))
      .sort(
        (a, b) => b.trigger.priority - a.trigger.priority || a.order - b.order,
      );
    if (candidates.length === 0) return this.ignored("no-trigger");

    // Highest priority first; a failed roll falls through to the next one.
    const factor = familiarity(this.visit);
    for (const [index, { def, trigger }] of candidates.entries()) {
      if (this.random() >= trigger.chance * factor) continue;
      const suppressed: SuppressedTrigger[] = candidates
        .filter((_, other) => other !== index)
        .map((c) => ({ entityId: c.def.entity.id, triggerId: c.trigger.id }));
      const intervening =
        trigger.intervenes &&
        !!def.intervention &&
        !this.intervened.has(def.entity.id);
      this.organicAppearances += 1;
      this.begin(def, trigger.id, signal.at, intervening);
      return {
        outcome: "appeared",
        entityId: def.entity.id,
        triggerId: trigger.id,
        intervention: intervening,
        suppressed,
      };
    }
    return this.ignored(
      "not-rolled",
      candidates.map((c) => ({
        entityId: c.def.entity.id,
        triggerId: c.trigger.id,
      })),
    );
  }

  /**
   * An Easter-egg appearance. Private: `sevenClick` is the only entry, so
   * its mode rules cannot be bypassed. Skips chance, gap and cap, is not counted
   * against them, and never intervenes. Recruiter allows one per session.
   */
  private summon(entityId: string, now: number): EntityDecision {
    this.advance(now);
    const def = this.definitions.find((d) => d.entity.id === entityId);
    if (!def) return this.ignored("unknown-entity");
    if (this.availabilityOf(def) === "none") {
      return this.ignored("mode-unavailable");
    }
    if (this.active || this.tail) return this.ignored("busy");
    if (this.mode === "recruiter") {
      if (this.recruiterEggUsed) return this.ignored("easter-egg-used");
      this.recruiterEggUsed = true;
    }
    this.begin(def, "easter-egg", now, false);
    return {
      outcome: "appeared",
      entityId,
      triggerId: "easter-egg",
      intervention: false,
      suppressed: [],
    };
  }

  /**
   * The seven-click Easter egg. Recruiter summons the Knight, Explorer picks
   * the Fairy (60%) or the Knight (40%), Engineer shows "stop." and nothing.
   */
  sevenClick(now: number): EntityDecision {
    if (this.mode === "engineer") {
      this.announce(STOP_MESSAGE);
      return this.ignored("mode-unavailable");
    }
    const type =
      this.mode === "recruiter"
        ? "KNIGHT"
        : this.random() < 0.6
          ? "FAIRY"
          : "KNIGHT";
    const def = this.definitions.find((d) => d.entity.type === type);
    return def
      ? this.summon(def.entity.id, now)
      : this.ignored("unknown-entity");
  }

  // -- internals ----------------------------------------------------------

  /** Recruiter is protected: it can never be `organic`, whatever a definition says. */
  private availabilityOf(def: EntityDefinition) {
    const value = def.availability[this.mode];
    return this.mode === "recruiter" && value === "organic"
      ? "easter-egg"
      : value;
  }

  private record(signal: EntitySignal) {
    const floor = signal.at - SIGNAL_WINDOW_MS;
    this.signals = [...this.signals, signal]
      .filter((s) => s.at >= floor)
      .slice(-SIGNAL_LIMIT);
  }

  private contextFor(now: number): TriggerContext {
    const signals = this.signals;
    return {
      now,
      mode: this.mode,
      count: (type, windowMs) =>
        signals.filter((s) => s.type === type && s.at > now - windowMs).length,
      last: (type) => [...signals].reverse().find((s) => s.type === type),
    };
  }

  private begin(
    def: EntityDefinition,
    triggerId: string,
    now: number,
    intervening: boolean,
  ) {
    const spec = def.intervention;
    const visibleFor =
      intervening && spec
        ? between(spec.durationMs, this.random)
        : between(def.visibleMs, this.random);
    this.active = {
      entity: def.entity,
      triggerId,
      startedAt: now,
      departsAt: now + visibleFor,
    };
    this.interventionUntil =
      intervening && spec ? now + visibleFor + spec.tailMs : null;
    this.tail = null;
    this.lingering = null;
    // The four-minute gap is between organic appearances; an Easter egg
    // neither waits for it nor restarts it.
    if (triggerId !== "easter-egg") this.lastAppearanceAt = now;
    this.appearanceCount += 1;
    if (intervening) this.intervened.add(def.entity.id);
    this.announce(
      intervening && spec
        ? spec.message
        : ORDINARY_MESSAGES[
            Math.floor(this.random() * ORDINARY_MESSAGES.length)
          ],
    );
    this.emit({
      type: "appeared",
      entity: def.entity,
      triggerId,
      at: now,
      intervening,
    });
  }

  private depart(at: number, reason: DepartureReason) {
    const active = this.active;
    if (!active) return;
    const releasesAt = this.interventionUntil;
    this.active = null;
    this.interventionUntil = null;
    this.lingering = { entity: active.entity, until: at + REACTION_DECAY_MS };
    // Suppression may outlive the entity (the Knight's extra 400ms).
    this.tail =
      reason === "elapsed" && releasesAt !== null && releasesAt > at
        ? { entity: active.entity, releasesAt }
        : null;
    this.emit({ type: "departed", entity: active.entity, at, reason });
    if (releasesAt !== null && !this.tail) {
      this.emit({
        type: "intervention-released",
        entity: active.entity,
        at,
      });
    }
  }

  /** Hard stop: no active entity, no suppression, no lingering effect. */
  private clear(now: number, reason: DepartureReason) {
    this.depart(now, reason);
    this.tail = null;
    this.lingering = null;
  }

  private ignored(
    reason: IgnoreReason,
    suppressed: readonly SuppressedTrigger[] = [],
  ): EntityDecision {
    return { outcome: "ignored", reason, suppressed };
  }

  private emit(event: EntityEvent) {
    for (const listener of this.listeners) listener(event);
  }
}
