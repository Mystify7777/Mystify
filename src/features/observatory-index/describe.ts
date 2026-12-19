import { appRegistry } from "@/components/shell/apps/app-registry";
import { appTitle } from "@/components/shell/apps/registry";
import { getProject } from "@/data/registry/store";
import type { IndexNode } from "@/features/observatory-index/types";
import { projectLabel } from "@/features/projects/portfolio";
import type { ObservatoryMode } from "@/lib/observatory-mode";

export interface NodeDescription {
  title: string;
  summary: string;
}

/**
 * A node's words, read from its source each time. The world stores only the
 * reference, so a project is never described in two places.
 */
export function describeNode(
  node: IndexNode,
  /** The visitor's mode, so an app a mode names differently is named that way. */
  mode: ObservatoryMode | null = null,
): NodeDescription | undefined {
  if (node.ref.kind === "project") {
    const project = getProject(node.ref.projectId);
    return (
      project && { title: projectLabel(project), summary: project.summary }
    );
  }
  const app = appRegistry.get(node.ref.appId);
  return app && { title: appTitle(app, mode), summary: app.description };
}
