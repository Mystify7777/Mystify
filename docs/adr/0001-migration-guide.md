# ADR-0001 migration guide: adopting the contract

How the existing Projects App adopts [the application contract](./0001-shell-application-contract.md) in #7/#8. **None of this is applied by #23.** The Projects App implementation (`projects-app.tsx`, `project-view.tsx`, the view model, depth and visualization code) is not modified at any step; it gets a thin adapter beside it.

## What stays exactly as it is

`ProjectsApp` keeps its props (`projectId`, `onSelectProject`), reads the mode from the store, and renders its own empty and not-found copy. The adapter below maps the contract onto those props.

## Step 1: the adapter and definition (new file, Projects code untouched)

`src/features/projects/app.tsx`:

```tsx
"use client";

import {
  SHARED_APP_ACCESS,
  defineApp,
  type AppProps,
} from "@/components/shell/apps/contract";
import { ProjectsApp } from "@/features/projects/projects-app";

function ProjectsAppAdapter({ intent, navigate }: AppProps) {
  const projectId =
    intent?.target?.kind === "project" ? intent.target.id : null;

  return (
    <ProjectsApp
      projectId={projectId}
      onSelectProject={(id) => navigate({ target: { kind: "project", id } })}
    />
  );
}

export const projectsApp = defineApp({
  id: "projects",
  title: "Projects",
  description: "Explore projects and their engineering evidence.",
  keywords: ["work", "portfolio", "case study"],
  access: SHARED_APP_ACCESS,
  accepts: ["project"],
  component: ProjectsAppAdapter,
});
```

The mapping is mechanical: `requestedProjectId` becomes `intent.target.id`, and `onSelectProject` becomes `navigate`.

## Step 2: the registry (#7)

`src/components/shell/apps/definitions.ts`:

```ts
import { createAppRegistry } from "@/components/shell/apps/registry";
import { projectsApp } from "@/features/projects/app";

export const appRegistry = createAppRegistry([projectsApp]);
```

## Step 3: store gains intent only (#7)

In `use-observatory-store.ts` add, and nothing else:

```ts
intents: Partial<Record<AppId, AppIntent>>;
setIntent: (appId: AppId, intent: AppIntent | undefined) => void;
```

`closeWindow` also clears that app's intent. The store does **not** import `appRegistry`; that would create a cycle (store, definitions, feature component, store).

## Step 4: a launch hook in the shell (#7)

```ts
function useLaunchApp() {
  const openWindow = useObservatoryStore((s) => s.openWindow);
  const restoreWindow = useObservatoryStore((s) => s.restoreWindow);
  const focusWindow = useObservatoryStore((s) => s.focusWindow);
  const setIntent = useObservatoryStore((s) => s.setIntent);
  const addNotification = useObservatoryStore((s) => s.addNotification);

  return useCallback(
    (request: LaunchRequest) => {
      const { mode, windows } = useObservatoryStore.getState();
      const plan = planLaunch(appRegistry, { mode, windows }, request);

      if (plan.kind === "launch") {
        // Minimized windows count toward the limit and are restored, never re-added.
        if (plan.windowAction === "open") openWindow(plan.window);
        else if (plan.windowAction === "restore") restoreWindow(plan.window.id);
        else focusWindow(plan.window.id);
        if (plan.intent) setIntent(plan.window.appId, plan.intent);
        return;
      }
      // Refused: tell the visitor, change nothing.
      addNotification({
        id: crypto.randomUUID(),
        message: describeRefusal(plan),
        createdAt: Date.now(),
      });
    },
    [openWindow, restoreWindow, focusWindow, setIntent, addNotification],
  );
}
```

`describeRefusal` is new copy; the `window-limit` wording ("Close a window to open Projects") is a #7 decision, `not-surfaced` copy belongs to Workstream 4.

## Step 5: the shell stops hard-coding Projects (#7)

In `observatory-shell.tsx`:

- Delete `PROJECTS_WINDOW`, the `requestedProjectId` state and `openProjects`.
- Retire Foundation (owner decision 4): delete `PLACEHOLDER_WINDOW`, the `foundation.open` command and its `WindowManager` block. No existing test references it.
- `RecruiterWorkspace onViewProject={(id) => launch({ appId: "projects", intent: { target: { kind: "project", id } } })}`.
- Replace the two hand-written `WindowManager` blocks with one loop over `appRegistry.all()`, passing each app `intent` from the store, the effective mode, and `navigate` (which calls `launch` for that app).
- Register `buildAppCommands(app, { mode, isOpen, open })` for every app as one batch effect, unregistering on cleanup.

## Step 6: `WindowManager` hardening (#7)

1. Keep the app mounted while minimized and hide it, so minimize preserves state. This is the one real behavior fix the contract needs.
2. Wrap the content in an error boundary that renders `describeAppState("unavailable", …)`.

## Step 7: Projects index and navigation (#8)

#8 adds an index inside the Projects App. It keeps using `navigate({ target })` for selection and `describeAppState("empty", "project")` for the no-selection view. No further contract change is needed.

## What the existing tests must still say

`observatory-shell.dom.test.tsx` should pass unchanged after steps 1-5: no Projects window until requested, one window reused for every request, `data-project` and `data-mode` as before, close then reopen on a different project, Mystify through the same renderer. New behavior to add tests for: the recruiter limit (a third app is refused with a notification), minimize keeps view state, and a throwing app shows the `unavailable` notice while the shell stays up.

## Behavior changes to expect

| Change                                                    | Why                                      |
| --------------------------------------------------------- | ---------------------------------------- |
| "Open Projects" appears in the command palette            | Derived from the definition              |
| Recruiter can hold two windows; a third launch is refused | Master Context 3.5, now enforced         |
| Minimize no longer discards in-window state               | Contract lifecycle                       |
| Launch with no mode selected uses the Recruiter fallback  | Matches Projects' existing depth default |
