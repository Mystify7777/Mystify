"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { getProject, getProjects } from "@/data/registry/store";
import { DEFAULT_MODE } from "@/features/projects/depth";
import { buildProjectIndex } from "@/features/projects/index-model";
import { projectLabel } from "@/features/projects/portfolio";
import { buildProjectActions } from "@/features/projects/project-actions";
import { ProjectIndex } from "@/features/projects/project-index";
import { ProjectView } from "@/features/projects/project-view";
import { buildProjectView } from "@/features/projects/view-model";
import { useObservatoryStore } from "@/state/use-observatory-store";

interface ProjectsAppProps {
  /**
   * Owned by the shell, so Recruiter cards, the index, the evolution chain and
   * the command palette all navigate through the same value. null = the index.
   */
  projectId: string | null;
  onSelectProject?: (projectId: string) => void;
  onShowIndex?: () => void;
  /** Launches the hosted project. Without it the launch action is omitted. */
  onLaunchLive?: (projectId: string) => void;
  /** Opens the project's investigation. Without it that action is omitted. */
  onInspect?: (projectId: string) => void;
  /** Where the visitor came from, when it was another window. */
  origin?: { label: string; onReturn: () => void } | null;
}

const BACK_BUTTON =
  "rounded-lg border border-white/10 px-3 py-1 font-mono text-[11px] text-observatory-ink transition duration-observatory ease-observatory hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";

/**
 * The shared Projects App. One implementation: the shell supplies which
 * project to show (or none, for the index), the session supplies the mode, the
 * registry supplies the truth. The index only navigates; every project is
 * rendered by the one Project View Engine.
 */
export function ProjectsApp({
  projectId,
  onSelectProject,
  onShowIndex,
  onLaunchLive,
  onInspect,
  origin,
}: ProjectsAppProps) {
  const mode = useObservatoryStore((state) => state.mode) ?? DEFAULT_MODE;
  const project = projectId ? getProject(projectId) : undefined;

  const projectModel = useMemo(
    () => (project ? buildProjectView(project, mode) : null),
    [project, mode],
  );
  const actions = useMemo(
    () => (project ? buildProjectActions(project) : null),
    [project],
  );
  const indexModel = useMemo(
    () => (projectId === null ? buildProjectIndex(getProjects(), mode) : null),
    [projectId, mode],
  );

  // Switching views replaces the content, so start at the top and move focus
  // into the new view. Skipped on first render so opening the window does not
  // steal focus.
  const regionRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const region = regionRef.current;
    if (!region) return;
    region.scrollTop = 0;
    region.focus({ preventScroll: true });
  }, [projectId]);

  const regionLabel = project
    ? projectLabel(project)
    : projectId === null
      ? "Project index"
      : "Project not found";

  return (
    <div
      ref={regionRef}
      role="region"
      aria-label={regionLabel}
      tabIndex={-1}
      className="max-h-[min(70vh,640px)] overflow-y-auto pr-1 outline-none"
    >
      {indexModel ? (
        <ProjectIndex
          model={indexModel}
          onOpenProject={(id) => onSelectProject?.(id)}
        />
      ) : (
        <div className="space-y-5">
          {onShowIndex || origin ? (
            <nav aria-label="Projects" className="flex flex-wrap gap-2">
              {origin ? (
                <button
                  type="button"
                  onClick={origin.onReturn}
                  className={BACK_BUTTON}
                >
                  ← Back to {origin.label}
                </button>
              ) : null}
              {onShowIndex ? (
                <button
                  type="button"
                  onClick={onShowIndex}
                  className={BACK_BUTTON}
                >
                  ← All projects
                </button>
              ) : null}
            </nav>
          ) : null}

          {projectModel ? (
            <ProjectView
              model={projectModel}
              onSelectProject={onSelectProject}
              actions={actions ?? undefined}
              onLaunchLive={
                onLaunchLive && projectId
                  ? () => onLaunchLive(projectId)
                  : undefined
              }
              onInspect={
                onInspect && projectId ? () => onInspect(projectId) : undefined
              }
            />
          ) : (
            <p className="text-sm text-observatory-muted">
              This project is not in the registry.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
