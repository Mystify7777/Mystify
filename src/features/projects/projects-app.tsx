"use client";

import React, { useMemo } from "react";
import { getProject } from "@/data/registry/store";
import { DEFAULT_MODE } from "@/features/projects/depth";
import { ProjectView } from "@/features/projects/project-view";
import { buildProjectView } from "@/features/projects/view-model";
import { useObservatoryStore } from "@/state/use-observatory-store";

interface ProjectsAppProps {
  /** Owned by the shell, so Recruiter cards and the evolution chain share it. */
  projectId: string | null;
  onSelectProject?: (projectId: string) => void;
}

/**
 * The shared Projects App. One implementation: the shell supplies which
 * project to show, the session supplies the mode, the registry supplies the
 * truth. A project index and project navigation are added on top of this in #8.
 */
export function ProjectsApp({ projectId, onSelectProject }: ProjectsAppProps) {
  const mode = useObservatoryStore((state) => state.mode) ?? DEFAULT_MODE;
  const project = projectId ? getProject(projectId) : undefined;
  const model = useMemo(
    () => (project ? buildProjectView(project, mode) : null),
    [project, mode],
  );

  return (
    <div className="max-h-[min(70vh,640px)] overflow-y-auto pr-1">
      {model ? (
        <ProjectView model={model} onSelectProject={onSelectProject} />
      ) : (
        <p className="text-sm text-observatory-muted">
          {projectId
            ? "This project is not in the registry."
            : "No project selected."}
        </p>
      )}
    </div>
  );
}
