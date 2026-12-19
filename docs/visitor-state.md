# Visitor state and Reset Observatory

The Observatory remembers a few things about the visitor in their own browser. **Reset Observatory** is the command that forgets all of them, so the next screen is a genuine first visit. It is run only by the visitor, from the command palette, after a confirmation. Nothing else triggers it: not a mode switch, not navigation, not a reload.

Reset clears browser state only. When a visitor opts in, `observatory.analytics` holds a random browser ID and expiry in local storage. Reset clears that key and stops further collection. Existing server samples and separately submitted feedback follow the [insights retention policy](engineering/insights.md).

## What is visitor-owned

Audited at `f5f4d1b`. The single source of truth is `VISITOR_STORAGE_KEYS` in `src/components/shell/visitor-data.ts`; this table explains it.

| Key                                                                    | Storage | Owner                                   | What it remembers                                                                                    |
| ---------------------------------------------------------------------- | ------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `observatory.mode`                                                     | local   | `use-observatory-store.ts`              | The perspective chosen last time                                                                     |
| `observatory.motion`                                                   | local   | `motion-preference.ts`                  | The reduced-motion choice                                                                            |
| `observatory.quickAccess`                                              | local   | `features/recruiter/quick-access.tsx`   | That the Recruiter Quick Access panel was dismissed                                                  |
| `observatory.dockOrder`                                                | local   | `components/shell/dock-order.ts`        | How the visitor arranged the dock's icons (Engineer)                                                 |
| `observatory.commandRecents`                                           | local   | `components/shell/command-recents.ts`   | The commands used recently in the command palette, per perspective (command IDs and timestamps only) |
| `mystify-observatory:intro-seen`                                       | local   | `observatory-boot/boot-state.ts`        | The opening animation has been seen                                                                  |
| `mystify-observatory:recruiter-intro-seen`, `explorer-…`, `engineer-…` | local   | `observatory-boot/boot-state.ts`        | Each perspective's entrance has been seen                                                            |
| `mystify-observatory:visits`                                           | local   | `entities/visit-count.ts`               | How many visits the visitor has made (gates what appears)                                            |
| `observatory.background`                                               | session | `components/shell/background-choice.ts` | The background picked for a screen from the desktop menu (lasts until the tab closes)                |
| `mystify-observatory:visit-counted`                                    | session | `entities/visit-count.ts`               | This tab's visit was already counted (bookkeeping, not itemised to the visitor)                      |

In memory, reset by `resetVisitorMemory()`:

| State                                                                                                                                                                                                                                                                | Reset to                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Observatory store: mode, windows, notifications, active window, window stacking counter                                                                                                                                                                              | A new visitor's state                                                                                                                                                                                                                                                                                                    |
| Session log                                                                                                                                                                                                                                                          | Empty                                                                                                                                                                                                                                                                                                                    |
| Chaos controls (Engineer experiments)                                                                                                                                                                                                                                | All switched back on, panel closed                                                                                                                                                                                                                                                                                       |
| Module-memory copies of stored state: dock order (Explorer's order, and Engineer's when storage is blocked) recent commands (kept when storage is blocked, and read back once the stored key is gone) and chosen backgrounds (also told to every screen showing one) | Forgotten via `forgetDockOrder()`, `resetRecentsMemory()` and `forgetBackgroundChoices()`. A storage scan cannot see these, and recent commands and backgrounds would otherwise reappear on the same page after their stored key was cleared, which is why the in-memory reset is explicit and not left to the page load |

The first visit also begins with the "Best in full screen" prompt. It is part of the intro flow and needs no key of its own, so clearing the intro keys brings it back (checked in a browser).

## What is deliberately not reset

- **Registered commands** are application configuration. Mode-specific ones leave by themselves once the mode is cleared; the reset never edits the list.
- **Portfolio content, project records, authored data, static assets, configuration.** Nothing here touches them.
- **Any storage key not on the list**, including look-alikes such as `observatory.something`. The reset removes the listed keys one by one. It never sweeps a prefix, so unrelated or future non-visitor data on the origin cannot be caught by accident.
- **Other sites, and the live project applications and their accounts.** Different origins; not reachable and not touched.

## Not persisted today (so nothing to clear)

- **Index and Explorer discovery progress.** `DiscoveryState` exists as a type in `features/observatory-index` (#126 will persist it) but nothing stores it yet. When it does, its key goes in the list (below). The guard test makes sure that cannot be forgotten.
- Dismissed notifications, contact form drafts, window positions and sizes: all held in memory only (component state or the stores above), never in storage. The full page load that ends the reset clears them.
- The portfolio stores no visitor preferences in cookies, IndexedDB, caches or service workers. GitHub sign-in uses authentication cookies. Use **Sign out** on `/owner` to end that session separately.

## Related, and not the same thing

- **The desktop context menu's "Reset the Observatory?"** (`context-menu-model.ts`, `hardReset`) is a second, separate reset that landed alongside this one. It asks for confirmation and reloads, but it deletes every key matching the two prefixes instead of using the list above, and it does not reset in-memory state. The two will disagree about any key that is not a visitor's choice, and about any in-memory copy. Unifying them (have the menu call `resetObservatory()` and delete `hardReset`) is the recommended follow-up; it is not done here.
- **Reset intro skip** (an older command) clears only the intro flags. It is a subset of this reset and is left as it was.
- The Terminal's `storage` command lists keys by the prefixes `observatory.` and `mystify-observatory:`. After a reset it shows nothing from the Observatory (other than keys the visitor created again since).

## How it works

`resetObservatory()` (`reset-observatory.ts`) runs three steps, in this order:

1. Reset the in-memory stores.
2. Clear the listed storage keys. This goes **last**, so nothing reacting to step 1 can write an old value back.
3. Load the entry page afresh (`returnToEntry()`, a full load that also drops a shared `?project=` link). A full load is deliberate: every component then starts from the cleared storage, so nothing in memory can carry the old visit over.

Clearing is best effort per key. If a storage area is blocked, the keys that could be cleared still are, and the failures are returned.

The confirmation gives **Cancel** initial focus, so a stray Enter cannot confirm. The list it shows ("what will be forgotten") is generated from the same registry that is cleared, so the promise and the action cannot drift apart.

## Adding visitor state

1. Export the key from the module that owns it (no duplicate string literals).
2. Add it to `VISITOR_STORAGE_KEYS` with a plain-words `remembers` line.
3. If it is **not** a visitor's choice (application configuration), add it to `KEPT_STORAGE_KEYS` with the reason instead.
4. If you add in-memory state that belongs to the visitor, reset it in `resetVisitorMemory()`.

A test in `visitor-data.test.ts` scans the source for Observatory-style keys (`observatory.*`, `mystify-observatory:*`) and fails until each one is in step 2 or 3.
