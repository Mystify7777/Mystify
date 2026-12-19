import type { AppId } from "@/components/shell/apps/contract";
import { projectLabel } from "@/features/projects/portfolio";
import { registrySources } from "@/features/projects/sources";
import { useObservatoryStore } from "@/state/use-observatory-store";

/**
 * How an app sends the visitor to the shared Projects window.
 *
 * The shell registers one command per project (`projects.open.<id>`) and one
 * for the index (`projects.open`). Apps run those rather than opening windows
 * themselves, because the shell decides what opening means: it applies the
 * window budget and explains a refusal. If the shell has no such command the
 * visitor is told, never left with a button that does nothing. The notice is
 * about the app that asked, so the dock marks that app's icon until it is read.
 */
/**
 * The apps that send the visitor to Projects. Add an app's id here when it
 * starts to; the type keeps a notice from naming an app that does not.
 */
export type ProjectOpenerAppId = Extract<AppId, "discover" | "trash">;

function runShellCommand(
  commandId: string,
  couldNotOpen: string,
  appId?: ProjectOpenerAppId,
) {
  const state = useObservatoryStore.getState();
  const command = state.commands.find((item) => item.id === commandId);
  if (command) {
    command.execute();
    return;
  }
  state.addNotification({
    id: `open-in-shell-${commandId}-${Date.now()}`,
    createdAt: Date.now(),
    severity: "warning",
    ...(appId ? { appIds: [appId] } : {}),
    message: `${couldNotOpen} could not be opened from here. Try the Projects window.`,
  });
}

/**
 * Open one project, by its stable registry id. `appId` is the app asking, so a
 * failure notice can mark it in the dock.
 */
export function openProjectInShell(
  projectId: string,
  appId?: ProjectOpenerAppId,
) {
  const project = registrySources.getProject(projectId);
  runShellCommand(
    `projects.open.${projectId}`,
    project ? projectLabel(project) : projectId,
    appId,
  );
}

/** Open the Projects window at its index. */
export function openProjectsIndexInShell(appId?: ProjectOpenerAppId) {
  runShellCommand("projects.open", "Projects", appId);
}
