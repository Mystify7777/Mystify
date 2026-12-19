import type { ModuleMap } from "../types";

/**
 * The window core of the Observatory shell: the files that open, place, list
 * and notify about windows. This is a hand-picked set of 14 files, not a whole
 * folder, so only links between these files are drawn; the shell's other files
 * (command palette, status bar, side panels, context menu and so on) are left
 * out on purpose. Links come from `scripts/module-imports.mjs`, run on a
 * checkout of Mystify at REVISION:
 *
 *   node scripts/module-imports.mjs <checkout> src --prefix @/=src/ --only \
 *     components/shell/observatory-shell.tsx components/shell/window-manager.tsx \
 *     components/shell/window-geometry.ts components/shell/chaos.tsx \
 *     components/shell/use-window-budget.ts components/shell/dock.tsx \
 *     components/shell/dock-order.ts components/shell/dock-arc.ts \
 *     components/shell/use-dock-reorder.ts components/shell/notifications.tsx \
 *     components/shell/notification-model.ts components/shell/apps/registry.ts \
 *     components/shell/apps/contract.ts state/use-observatory-store.ts
 *
 * Type-only imports are not links (see the script). The revision is the merge
 * commit of PR #235; these files are unchanged on master since.
 */
export const mystifyShellMap: ModuleMap = {
  projectId: "mystify",
  scope: "the Observatory shell's window core",
  folder: "src",
  revision: "baf8030c2783d234d51378b77ccbbce22933f6e1",
  modules: [
    {
      id: "shell",
      file: "components/shell/observatory-shell.tsx",
      description:
        "The shell itself: holds the visitor's mode, the intro and the command palette, and opens windows through the window budget.",
    },
    {
      id: "window-manager",
      file: "components/shell/window-manager.tsx",
      description:
        "Draws one app's window frame from the store: floating and movable on a desktop, a single sheet on small screens, and hidden when chaos switches windows off.",
    },
    {
      id: "window-geometry",
      file: "components/shell/window-geometry.ts",
      description:
        "Pure geometry for floating windows: default placement, move, resize, keeping a window inside the workspace and snapping to its edges.",
    },
    {
      id: "chaos",
      file: "components/shell/chaos.tsx",
      description:
        "The Engineer chaos switches: components that really are not rendered while off, and put back on leaving Engineer.",
    },
    {
      id: "window-budget",
      file: "components/shell/use-window-budget.ts",
      description:
        "Enforces the per-mode window limit when opening, and decides what happens to open windows when the mode changes.",
    },
    {
      id: "dock",
      file: "components/shell/dock.tsx",
      description:
        "The dock: app launchers on an arc, with hover names per mode, notice dots from notifications and visitor reordering.",
    },
    {
      id: "dock-order",
      file: "components/shell/dock-order.ts",
      description:
        "The visitor's chosen launcher order: kept for the session in Explorer, in localStorage in Engineer, fixed in Recruiter; ignored if it no longer matches the launchers.",
    },
    {
      id: "dock-arc",
      file: "components/shell/dock-arc.ts",
      description:
        "The dock's shallow parabola, and a frame-time guard that freezes the arc during a drag when frames run slow.",
    },
    {
      id: "dock-reorder",
      file: "components/shell/use-dock-reorder.ts",
      description:
        "Pointer reordering for the dock: press and move with a mouse, press and hold for touch; React only sees the final order.",
    },
    {
      id: "notifications",
      file: "components/shell/notifications.tsx",
      description:
        "Toasts for important notices only, at most three; closing one leaves the notice in the bell's panel.",
    },
    {
      id: "notification-model",
      file: "components/shell/notification-model.ts",
      description:
        "The rules for notices: fade after 10 minutes, expire after 60, what the badge counts and what an app's dock icon shows.",
    },
    {
      id: "app-registry",
      file: "components/shell/apps/registry.ts",
      description:
        "Validates the list of registered apps at load and plans what a launch does: open, restore a minimized window, or focus one.",
    },
    {
      id: "app-contract",
      file: "components/shell/apps/contract.ts",
      description:
        "Types and constants of the application contract: the reserved app IDs, launch intents and the window limit for each mode.",
    },
    {
      id: "store",
      file: "state/use-observatory-store.ts",
      description:
        "The Zustand store the shell is built on: mode, windows, focus and notifications.",
    },
  ],
  links: [
    { from: "shell", to: "chaos" },
    { from: "shell", to: "dock" },
    { from: "shell", to: "notifications" },
    { from: "shell", to: "window-manager" },
    { from: "shell", to: "window-budget" },
    { from: "shell", to: "app-registry" },
    { from: "shell", to: "store" },
    { from: "window-manager", to: "app-registry" },
    { from: "window-manager", to: "window-geometry" },
    { from: "window-manager", to: "chaos" },
    { from: "window-manager", to: "store" },
    { from: "chaos", to: "store" },
    { from: "window-budget", to: "app-contract" },
    { from: "window-budget", to: "app-registry" },
    { from: "window-budget", to: "store" },
    { from: "dock", to: "dock-order" },
    { from: "dock", to: "notification-model" },
    { from: "dock", to: "dock-arc" },
    { from: "dock", to: "dock-reorder" },
    { from: "dock", to: "store" },
    { from: "dock-reorder", to: "dock-arc" },
    { from: "notifications", to: "notification-model" },
    { from: "notifications", to: "store" },
    { from: "app-registry", to: "app-contract" },
    { from: "store", to: "notification-model" },
  ],
};
