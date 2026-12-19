import type { ModuleMap } from "../types";

/**
 * Inside `@devlens/panel`, the one DevLens package big enough to need its own
 * map. The files are `panel.ts` and everything it depends on, found with
 * `scripts/module-imports.mjs` on a checkout of DevLens at REVISION:
 *
 *   node scripts/module-imports.mjs <checkout> packages/panel/src --reach panel.ts
 *
 * A link means the file imports the other (type-only imports are not links).
 * Left out: `index.ts`, the public entry that only re-exports, and
 * `theme/contrast.ts`, which only the contrast test imports. Imports of other
 * packages, such as `@devlens/core`, are not files of this folder.
 *
 * Descriptions are written from reading each file at that revision. Re-run
 * both before changing the revision.
 */
export const devlensPanelMap: ModuleMap = {
  projectId: "devlens",
  tab: "@devlens/panel",
  scope: "the files inside @devlens/panel",
  folder: "packages/panel/src",
  revision: "6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d",
  modules: [
    {
      id: "panel",
      file: "panel.ts",
      description:
        "The panel's controller: wires the controls, filters, search, navigation, export and import to the store, and caps the rendered rows.",
    },
    {
      id: "overlay",
      file: "overlay.ts",
      description:
        "Mounts the panel into a shadow root and owns hide and show, so the panel's styles stay apart from the page.",
    },
    {
      id: "styles",
      file: "styles.ts",
      description:
        "The panel stylesheet, a plain string injected into the shadow root: dark by default, light by the system setting or an explicit choice.",
    },
    {
      id: "tokens",
      file: "theme/tokens.ts",
      description:
        "The semantic colour tokens as plain data, so the contrast test reads the same values that ship.",
    },
    {
      id: "renderer",
      file: "renderer.ts",
      description:
        "Draws the event list and the inspector as two separate regions; the list is rebuilt when the store changes, not when the selection does.",
    },
    {
      id: "event-row",
      file: "components/event-row.ts",
      description:
        "Builds one row of the event list, with the search query highlighted in it.",
    },
    {
      id: "inspector",
      file: "components/inspector.ts",
      description:
        "The always-mounted detail view of the selected event, with an empty state when nothing is selected.",
    },
    {
      id: "toolbar",
      file: "components/toolbar.ts",
      description:
        "The filter controls. It knows nothing of the filter engine; it only reports changes through a callback.",
    },
    {
      id: "search-box",
      file: "components/search-box.ts",
      description:
        "The search control. It only reports the query through a callback; the engine is elsewhere.",
    },
    {
      id: "session-controls",
      file: "components/session-controls.ts",
      description:
        "Pause or resume, clear, export and import, kept apart from the toolbar because they have nothing to do with filtering.",
    },
    {
      id: "trigger",
      file: "components/trigger.ts",
      description:
        "The floating button that hides and shows the whole panel, the one control that stays when the rest is hidden.",
    },
    {
      id: "filters",
      file: "filters.ts",
      description:
        "Filter state and applyFilters; an empty list for a dimension means no constraint, and the state is the developer's choice, not store state.",
    },
    {
      id: "search",
      file: "search.ts",
      description:
        "Case-insensitive substring search over an event's developer-facing text fields; absent fields never match.",
    },
    {
      id: "navigation",
      file: "navigation.ts",
      description:
        "Works out which row comes next, previous, first or last for the keyboard, from the rows shown and the current selection.",
    },
    {
      id: "serialize",
      file: "serialize.ts",
      description:
        "Turns an array of events into a pretty-printed JSON string; a pure leaf with no dependency on the panel or the store.",
    },
    {
      id: "import",
      file: "import.ts",
      description:
        "Parses and validates an exported session and adds its events to the store; invalid input gives a structured error, not an exception.",
    },
    {
      id: "highlight",
      file: "highlight.ts",
      description:
        "Wraps each case-insensitive match of the query in a mark element, as a fragment ready to append.",
    },
    {
      id: "constants",
      file: "constants.ts",
      description:
        "The cap on rendered rows (300), enforced by the panel before it calls the renderer.",
    },
  ],
  links: [
    { from: "panel", to: "overlay" },
    { from: "panel", to: "renderer" },
    { from: "panel", to: "toolbar" },
    { from: "panel", to: "search-box" },
    { from: "panel", to: "session-controls" },
    { from: "panel", to: "trigger" },
    { from: "panel", to: "constants" },
    { from: "panel", to: "filters" },
    { from: "panel", to: "search" },
    { from: "panel", to: "navigation" },
    { from: "panel", to: "serialize" },
    { from: "panel", to: "import" },
    { from: "overlay", to: "styles" },
    { from: "renderer", to: "event-row" },
    { from: "renderer", to: "inspector" },
    { from: "styles", to: "tokens" },
    { from: "event-row", to: "highlight" },
    { from: "inspector", to: "highlight" },
  ],
};
