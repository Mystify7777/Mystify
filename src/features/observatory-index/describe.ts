import { appRegistry } from "@/components/shell/apps/app-registry";
import { getProject } from "@/data/registry/store";
import type { IndexNode } from "@/features/observatory-index/types";
import { projectLabel } from "@/features/projects/portfolio";

export interface NodeDescription {
  title: string;
  summary: string;
}

/**
 * A node's words, read from its source each time. The world stores only the
 * reference, so a project is never described in two places.
 */
export function describeNode(node: IndexNode): NodeDescription | undefined {
  if (node.ref.kind === "project") {
    const project = getProject(node.ref.projectId);
    return (
      project && { title: projectLabel(project), summary: project.summary }
    );
  }
  const app = appRegistry.get(node.ref.appId);
  return app && { title: app.title, summary: app.description };
}
