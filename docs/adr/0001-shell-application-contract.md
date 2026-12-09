# ADR-0001: Shell application contract

- **Status:** Proposed (issue #23). Owner decisions on the five open questions are recorded below.
- **Scope:** the contract future Observatory applications follow. Not a migration of the Projects App; that happens in #7/#8 (see [the migration guide](./0001-migration-guide.md)).
- **Code:** `src/components/shell/apps/` (`contract.ts`, `registry.ts`, `registry.test.ts`) and `src/lib/observatory-mode.ts`. Additive, and nothing is wired into the shell yet. The only existing files touched are two type-only lines that make `ObservatoryMode` re-export from its new neutral home (see decision 2 under Consequences).

## Context

The shell hosts one real application (Projects) and one placeholder (Foundation). Both are wired by hand. The next apps (Profile, Lab, Certifications, then Explorer and Engineer surfaces) would each repeat that wiring, and the Master Context rules that cut across apps are currently enforced nowhere.

### Audit of what exists

| Area                 | Today                                                                                                                                                                                                                                                    | Where                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| App identity         | Ad hoc `{ id, title, appId }` constants inside the shell component. `id` and `appId` are always equal.                                                                                                                                                   | `observatory-shell.tsx:19-31`, `types.ts:3-10`                                  |
| Mounting             | Each app is a hand-written `<WindowManager windowId=…>` block.                                                                                                                                                                                           | `observatory-shell.tsx:149-171`                                                 |
| Open / focus         | `openWindow` is idempotent per window ID: it restores, un-minimizes and raises an existing window, otherwise appends. This is the singleton-per-app behavior the shell test asserts.                                                                     | `use-observatory-store.ts:91-115`, `observatory-shell.dom.test.tsx:74`          |
| Minimize / close     | Minimize flips a flag and the window renders `null`, so **its content unmounts and loses local state**. Close removes the record.                                                                                                                        | `window-manager.tsx:19`, `use-observatory-store.ts:133,158`                     |
| Window limits        | Master Context 3.5 says Recruiter 2, Explorer 4, Engineer 4. **Not enforced anywhere**; the store has no mode awareness.                                                                                                                                 | `use-observatory-store.ts`                                                      |
| Commands             | A flat global list. `useShellCommand` registers one command per call and re-registers on identity change. Not mode-aware; no ownership. The one app command (`foundation.open`) happens to already follow `<appId>.open`.                                | `use-shell-command.ts`, `command-palette.tsx:13`, `observatory-shell.tsx:83-93` |
| Launch payload       | Which project Projects shows is `useState` in the shell (`requestedProjectId`). Recruiter cards and the evolution chain both set it through callbacks.                                                                                                   | `observatory-shell.tsx:41,63-69,151-154`                                        |
| Modes and depth      | The store holds the mode. Depth is a Projects-private table (`MODE_DEPTH`), with the "no mode means Recruiter" fallback defined there too.                                                                                                               | `features/projects/depth.ts:38,78`                                              |
| Empty / error states | Projects renders two inline strings. There is no shared wording and no isolation if an app throws.                                                                                                                                                       | `projects-app.tsx:34-38`                                                        |
| Traversal            | None at the shell level. Cross-links are only the callbacks above, carrying a bare project ID.                                                                                                                                                           | `flagship-card.tsx:56`, `evolution-chain.tsx:45`                                |
| Incidental           | `ObservatoryMode` was declared twice (`use-observatory-store.ts:9`, `mode-gateway.ts:1`), now resolved by `src/lib/observatory-mode.ts`. The store still imports types from `components/shell`, so state depends on a component directory; not blocking. |                                                                                 |

## Decision

### 1. Stable app IDs and metadata

`APP_IDS` in `contract.ts` is the closed list: `projects`, `profile`, `lab`, `certifications`. (The Foundation placeholder has no production ID; it is retired in #7, see below.) An ID is lowercase kebab-case, has no dot, and never changes once shipped. The list is closed and holds the applications the architecture has already committed to: **these IDs are reserved, not a promise that each app is built.** Only a registered definition makes an app exist; launching a reserved ID with no definition is `unknown-app`. A new ID is added only for a newly committed application. The ID is the window ID, the command namespace and the key for the app's launch intent. One window per app; multiple instances are out of scope (the store keeps `id` and `appId` separate, so that door stays open).

An `AppDefinition` carries: `id`, `title`, `description`, optional `keywords`, `access`, optional `accepts`, `component`, and optional `commands`. Nothing else. No icons, sizes, permissions or lifecycle hooks until an app actually needs one.

### 2. Supported modes and access depth

`access` is a map from mode to a coarse `AccessDepth` (`summary` | `connected` | `anatomy`). A mode with an entry surfaces the app at that depth; a mode without one does not. Shared apps use `SHARED_APP_ACCESS` (Recruiter summary, Explorer connected, Engineer anatomy), per Master Context 3.7.

Depth is **surfacing, never authority** (Cross-Link Law 01, Write Boundary Law). The shell reads only this label. Fine-grained depth tables such as Projects' `MODE_DEPTH` stay inside the app and are not a contract concern. With no mode selected the shell assumes `FALLBACK_MODE` (Recruiter), the same bounded default Projects already uses.

### 3. Open, focus and lifecycle

States are derived from the window record: **closed** (no record), **open**, **minimized**. Rules:

- Launching an app that has a window never opens a second one. A minimized window is **restored** and focused; a showing one is focused. The plan says which (`windowAction`: `open`, `restore` or `focus`).
- Launching without an intent keeps the app's current intent. Launching with one replaces it. A palette "Open Projects" must not wipe what you were looking at.
- Closing discards the window and its intent. Reopening starts fresh.
- Minimizing **must preserve app state**. Today it does not (it unmounts). The fix is to keep the app mounted and hidden; that is a `WindowManager` change for #7, listed in the migration guide.
- The window budget is checked last, and only for a window that would be new. Every open window counts, **minimized ones included** (they stay in the dock). Restoring or focusing an existing window never counts against it, so a full budget never blocks returning to an app. At the limit the launch is **refused with an explanation**, never by silently closing another window.

`planLaunch(registry, state, request)` is the single pure function that makes these decisions. The store applies the result, so the rules sit in one tested place. Outcomes: `launch` (with `windowAction`), `unknown-app`, `not-surfaced`, `unsupported-target`, `window-limit`. The check order is fixed in that order.

### 4. State ownership

| Owner                      | Holds                                                                                                                                          | Must not hold                                                       |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Shell store                | Mode, window records (open, minimized, z-order, active), notifications, command list, and per-app **intent** (what the app was asked to show). | Any domain data.                                                    |
| App                        | Ephemeral view state (scroll, expanded sections). Lost on close.                                                                               | Anything another surface must also see; that belongs in the intent. |
| Registry (`data/registry`) | All domain truth.                                                                                                                              | Presentation.                                                       |

Apps read the registry through `data/registry/store` and never copy records into state. Apps receive no registry mutators (Write Boundary Law).

The shell store **must not import the app definitions**. Definitions import feature components, which import the store; that would be a cycle. Launching therefore lives in a shell hook that reads the store, calls `planLaunch` with the registry, then calls `openWindow` and `setIntent`. The store only gains `intents` and `setIntent`.

### 5. Command registration

- The shell derives `<id>.open` ("Open <title>") from the definition. Apps do not write it, and may not redefine it.
- An app may contribute more commands through `commands(context)`. Every ID must be `<id>.<verb>`; `buildAppCommands` throws on anything else.
- Commands exist only for apps the current mode surfaces, so the palette never lists what the visitor cannot reach. An app's own commands exist only while its window is open.
- Shell-level commands keep the `shell.` prefix.
- Registration reuses the existing `registerCommand` / `unregisterCommand` store actions, applied as a batch because hooks cannot be called in a loop.

### 6. Empty and error states

Three states besides content, with one wording from `describeAppState(kind, subject)`:

| Kind          | When                                                                         | Copy (subject = "project")                                                             |
| ------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `empty`       | No target given.                                                             | "No project selected."                                                                 |
| `not-found`   | Target is not in the registry.                                               | "This project is not in the registry."                                                 |
| `unavailable` | The app threw while rendering (caught by a per-window boundary added in #7). | "This project view could not be displayed. The rest of the Observatory is unaffected." |

The first two are exactly Projects' current strings, so adopting them changes no copy. Rendering follows the design system: muted text, amber for emphasis, never red (red is for terminal `[ERROR]` output only). A failing app must not take the shell down.

### 7. Traversal integration

An app is entered through `AppIntent`, whose only field is `target?: { kind, id }`: a pointer to a registry node, never a copy of it. This is the whole integration, and it follows the Constitution:

- **Reachability, not authority** (Art. 47, 56): a target says where to look. The destination app resolves it against the registry and decides what to show, including `not-found`.
- **Mode never changes legality** (Cross-Link Law 01): the shell never says a traversal is illegal because of mode. If the mode does not surface the app, the plan is `not-surfaced`, a statement about surfacing only.
- **No silent drops**: an app declares `accepts` (the registry kinds it renders). A target of another kind yields `unsupported-target` instead of opening the app and ignoring it.
- **Class is deliberately absent.** A traversal class (Art. 49-54) can be added later as an optional field on `AppIntent` without breaking anything. Nothing needs it yet.

### 8. Smallest practical registration mechanism

One static array, validated once:

```ts
export const appRegistry = createAppRegistry([projectsApp]);
```

`createAppRegistry` throws on an undeclared ID, a duplicate, a blank title, or an app with no supported mode, so a bad registration fails at load and in tests, not at click time. Adding a built app is: write a definition and append it to the array (its ID is already reserved; an application outside the committed list first needs its ID added to `APP_IDS`). There is no discovery, no dynamic registration, no lifecycle hooks, no plugin API. `component` may be `React.lazy(...)` if a heavy app wants it.

## Alternatives rejected

- **Dynamic `registerApp()` at import time.** Order-dependent, hard to test, and hides what is registered. A static array is greppable.
- **App-level `isAvailable` / `planned` flag.** Unbuilt apps are simply not registered; a launch to one is `unknown-app`. A flag invites rendering intent as state, which the project's honesty rules forbid.
- **Store imports the registry and exposes `launchApp`.** Creates the import cycle above.
- **Evicting the oldest window at the limit.** Closing something the visitor opened, silently, is the wrong default. Refuse and explain.
- **Putting depth tables in the contract.** They are per-app detail; the shell only needs the coarse label.

## Consequences

- New apps cost one ID, one definition and one array entry, and inherit window limits, mode gating, commands and state wording.
- Adoption changes visible behavior in four places, all intended: the window limit becomes enforced, Projects gains a palette command, minimize stops losing state, and a launch with no mode selected uses the Recruiter fallback.
- `ObservatoryMode` now lives in `src/lib/observatory-mode.ts`. The contract and registry import it from there and never from the Zustand store. The store and `mode-gateway.ts` re-export it, replacing their two separate declarations, so every existing import still resolves. One small pre-existing issue remains, noted and not fixed: `DEFAULT_MODE` lives in `features/projects/depth.ts` rather than reusing the contract's `FALLBACK_MODE`.

## Owner decisions

Confirmed on #23.

1. **Window limit: refuse and notify.** The launch is refused with a notification. An existing window is never silently replaced.
2. **Closing clears the app's intent.** Reopening starts fresh.
3. **One window per app.** Multiple instances remain deferred.
4. **Foundation is retired during #7.** It has no production ID in the contract. In #7, delete `PLACEHOLDER_WINDOW`, the `foundation.open` command and its `WindowManager` block from the shell; no existing test references it. The contract's own tests do not use it either.
5. **Not-surfaced wording is left to Workstream 4.** The plan result is `{ kind: "not-surfaced", appId, mode }`: it says the app is not surfaced in that mode and nothing about legality. The shell must not translate it into "not allowed" or "forbidden", because modes decide surfacing, not authority (Cross-Link Law 01).
