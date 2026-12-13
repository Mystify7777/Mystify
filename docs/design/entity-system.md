# Shared entity runtime (#127)

Implements the "Shared Entity System" of brief section 5. Code: `src/features/entities/`.
It coordinates appearances. It contains no Knight or Fairy content and no Index.

## Contract for Knight (#128) and Fairy (#129)

Each supplies one `EntityDefinition`:

- `entity` - `{ id, name, type }` only. No state.
- `availability` per mode: `organic`, `easter-egg` or `none`.
- `visibleMs` - `[min, max]` normal visible time.
- `triggers` - `{ id, priority, chance, intervenes, test(signal, ctx) }`. `test` is
  pure. `ctx.count(type, windowMs)` and `ctx.last(type)` read the runtime's signal history.
- `intervention` (optional) - `{ durationMs, tailMs, message }`.

Feed it real events with `report({ type, at })`. Read `snapshot()` (or
`useEntityRuntime`) to render and to apply cursor effects: `active`,
`intervention` (`entityVisible`, `releasesAt`) and `lingering` (environmental
reaction, 600ms decay). Subscribe for `appeared`, `departed`,
`intervention-released`. Entities never create a runtime, own the Index, or
announce on their own.

## Rules the runtime enforces (in this order)

1. Mode: Recruiter is never organic, even if a definition says so. Fairy and
   Knight availability comes from their definitions.
2. Busy: nothing starts while an entity is present or its suppression tail runs.
3. Gap: at least 4 minutes between appearance starts.
4. Cap: 2 (visit 1), 3 (visits 2-3), 4 (visits 4+) organic appearances per session.
5. Collisions: qualifying triggers sort by priority, then registration order.
   The first to pass its roll wins; a failed roll falls through to the next.
   Losers are returned as `suppressed` and are not removed; they can qualify on
   a later signal.
6. Chance: `trigger.chance`, multiplied by a familiarity factor after visit 5
   (assumption below).
7. Intervention: only if the trigger sets `intervenes`, the definition has an
   `intervention`, and the entity has not already intervened this session.
   Otherwise it is an appearance only.

Signals are recorded even when a gate refuses them, so later triggers see real
history. History is bounded (5 minutes, 200 signals).

## Easter egg

`sevenClick(now)`: Recruiter summons the Knight (once per session), Explorer
picks Fairy 60% / Knight 40%, Engineer announces `stop.` and summons nothing.
The summon step is private so these mode rules cannot be bypassed. A summon skips chance, gap and cap, does not count against them, and never intervenes.

## Cleanup

`definitions` passed to the hook must be a stable, module-level constant; a new array resets the runtime.

Mode change and `dispose` depart the entity at once and clear suppression and
lingering effects, then emit `changed` so subscribers publish the final state. `useEntityRuntime` also clears its timer on unmount.

## State

Everything is in memory for the session. The one persisted value is the visit
number (`localStorage`, counted once per tab session, which needs `sessionStorage`; without it the stored count is returned unchanged), because the caps depend on it.

## Assumptions to confirm

- After visit 5, chance is multiplied by 0.85 per extra visit (0.85, 0.72, 0.61, ...), floored at 25%. The brief only says "gradually decline".
- Easter-egg summons do not use up the organic cap or gap. **Owner to confirm**: the brief does not say whether they are exempt.
- The cap and gap are global across entities, not per entity.
- Ordinary appearance messages are chosen at random from the two in the brief; an
  intervention announces its own message instead.
- The visit counter keys `mystify-observatory:visits` and `:visit-counted` are new.

## Not done here (integration)

The hook is not mounted in the shell yet. Remaining: mount it from the shell,
supply real signals (chaos toggles, terminal commands, FPS, dwell), the
Knight/Fairy definitions and visuals, pointer interception, environmental
reactions and traces (#130), and the Index (#124-#126).
