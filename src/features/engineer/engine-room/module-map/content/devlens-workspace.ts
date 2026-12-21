import type { ModuleMap } from "../types";

/**
 * The packages of the DevLens workspace, each shown by its entry file. Links
 * come from `scripts/workspace-deps.mjs`, run on a checkout of DevLens at
 * REVISION:
 *
 *   node scripts/workspace-deps.mjs <checkout> packages/core packages/network \
 *     packages/console packages/runtime packages/react packages/panel \
 *     apps/playground=main.ts
 *
 * A link means the package lists the other as a `workspace:` dependency AND
 * its source imports it; the script stops with an error if the two disagree.
 * Type-only imports are counted, because the packages plug into the contract
 * that `@devlens/core` defines. At this revision four of the five libraries
 * use core only for types (network in 4 files, console 3, runtime 5, react 1),
 * and the panel uses it in 10 files for types and 1 for a value; the
 * playground imports core and every library as values and wires them
 * together.
 *
 * Descriptions of the libraries follow each package.json "description".
 */
export const devlensWorkspaceMap: ModuleMap = {
  projectId: "devlens",
  tab: "Workspace",
  scope: "the DevLens workspace",
  unit: "package",
  folder: "",
  revision: "6b5e2e15b9f1b283b896a670f0c0add57d2c8b5d",
  modules: [
    {
      id: "playground",
      label: "@devlens/playground",
      file: "apps/playground/main.ts",
      description:
        "The demo app: creates the bus and store, installs the runtime, console, network and panel plugins, and mounts the React error boundary.",
    },
    {
      id: "network",
      label: "@devlens/network",
      file: "packages/network/src/index.ts",
      description:
        "Intercepts fetch and XMLHttpRequest (asynchronous only) and reports completed network requests to the event bus.",
    },
    {
      id: "console",
      label: "@devlens/console",
      file: "packages/console/src/index.ts",
      description:
        "Intercepts console.log, info, debug, warn and error and reports them to the event bus, keeping the native console behavior.",
    },
    {
      id: "runtime",
      label: "@devlens/runtime",
      file: "packages/runtime/src/index.ts",
      description:
        "Captures JavaScript runtime errors and unhandled promise rejections and reports them to the event bus.",
    },
    {
      id: "react",
      label: "@devlens/react",
      file: "packages/react/src/index.ts",
      description:
        "A React error boundary that reports caught component errors to the event bus.",
    },
    {
      id: "panel",
      label: "@devlens/panel",
      file: "packages/panel/src/index.ts",
      description:
        "A floating, Shadow-DOM-isolated overlay that renders the events live.",
    },
    {
      id: "core",
      label: "@devlens/core",
      file: "packages/core/src/index.ts",
      description:
        "The framework-agnostic event bus, store and plugin API that every other package uses.",
    },
  ],
  links: [
    { from: "network", to: "core" },
    { from: "console", to: "core" },
    { from: "runtime", to: "core" },
    { from: "react", to: "core" },
    { from: "panel", to: "core" },
    { from: "playground", to: "core" },
    { from: "playground", to: "runtime" },
    { from: "playground", to: "console" },
    { from: "playground", to: "network" },
    { from: "playground", to: "panel" },
    { from: "playground", to: "react" },
  ],
};
