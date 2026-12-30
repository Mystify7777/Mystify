"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import "@/components/motion/motion.css";
import { useProjectTransitions } from "@/features/projects/use-project-transitions";
import { getProject, getProjects } from "@/data/registry/store";
import { DEFAULT_MODE } from "@/features/projects/depth";
import { buildProjectIndex } from "@/features/projects/index-model";
import { projectLabel } from "@/features/projects/portfolio";
import { buildProjectActions } from "@/features/projects/project-actions";
import { projectLink } from "./project-link";
import { ProjectIndex } from "@/features/projects/project-index";
import { ProjectShowcase } from "@/features/projects/project-showcase";
import { ProjectView } from "@/features/projects/project-view";
import { useFillHeight } from "@/features/projects/use-fill-height";
import { buildProjectView } from "@/features/projects/view-model";
import { useObservatoryStore } from "@/state/use-observatory-store";

import {
  TechnologyFilters,
  matchesDiscovery,
  emptyDiscovery,
  type SearchProps,
} from "@/features/explorer/compact-explorer";
interface ProjectsAppProps {
  discovery?: SearchProps;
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
  "min-h-11 rounded-lg border border-white/10 px-3 py-1 font-mono text-[11px] text-observatory-ink transition duration-observatory ease-observatory hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";

function CopyProjectLink({ id }: { id: string }) {
  const [result, setResult] = useState<string | null>(null);
  async function copy() {
    const url = projectLink(id);
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult(url);
    }
  }
  return (
    <>
      <button type="button" className={BACK_BUTTON} onClick={copy}>
        Copy project link
      </button>
      {result === "copied" ? (
        <span role="status" className="self-center text-xs">
          Link copied
        </span>
      ) : result ? (
        <label className="w-full text-sm">
          Copy this link
          <input
            className="block w-full bg-transparent py-2"
            readOnly
            value={result}
            onFocus={(event) => event.target.select()}
          />
        </label>
      ) : null}
    </>
  );
}

/**
 * The shared Projects App. One implementation: the shell supplies which
 * project to show (or none, for the index), the session supplies the mode, the
 * registry supplies the truth. The index only navigates; every project is
 * rendered by the one Project View Engine.
 */
/**
 * The least height a showcase card can have without clipping its buttons: a
 * chapter's text and two rows of actions need about this much. A window shorter
 * than this scrolls instead of cutting the actions off.
 */
const SHOWCASE_MIN_HEIGHT = 440;

export function ProjectsApp({
  discovery,
  projectId,
  onSelectProject,
  onShowIndex,
  onLaunchLive,
  onInspect,
  origin,
}: ProjectsAppProps) {
  const mode = useObservatoryStore((state) => state.mode) ?? DEFAULT_MODE;
  // Explorer opens on the Showcase and can browse the index; Recruiter opens
  // on the index and can switch the Showcase on; Engineer has the index only.
  const showcaseMode = mode === "engineer" ? null : mode;
  const [wantsShowcase, setWantsShowcase] = useState(
    mode === "explorer" && !discovery,
  );
  const compactExplorer = !!discovery;
  useEffect(
    () => setWantsShowcase(mode === "explorer" && !compactExplorer),
    [mode, compactExplorer],
  );
  const showcase = showcaseMode !== null && wantsShowcase;
  const project = projectId ? getProject(projectId) : undefined;

  const projectModel = useMemo(
    () => (project ? buildProjectView(project, mode) : null),
    [project, mode],
  );
  const actions = useMemo(
    () => (project ? buildProjectActions(project) : null),
    [project],
  );
  const [local, setLocal] = useState(emptyDiscovery);
  const search = discovery?.value ?? local;
  const change = discovery?.change ?? setLocal;
  const filter = search.query;
  const indexModel = useMemo(
    () =>
      projectId === null
        ? buildProjectIndex(
            getProjects().filter((p) => matchesDiscovery(p, search)),
            mode,
          )
        : null,
    [projectId, mode, search],
  );

  // Switching views replaces the content, so start at the top and move focus
  // into the new view. Skipped on first render so opening the window does not
  // steal focus.
  const regionRef = useRef<HTMLDivElement>(null);
  const showcaseHeaderRef = useRef<HTMLDivElement>(null);
  // The showcase card fills its window, however large the window is.
  const fill = useFillHeight(regionRef, showcaseHeaderRef, {
    // Desktop chapters scroll internally. Reserve room for navigation and
    // avoid forcing a second scroll region around the entire story.
    min: 220,
    enabled: showcase && projectId === null,
  });
  const { rememberOrigin, close } = useProjectTransitions(
    regionRef,
    projectId,
    mode,
  );

  const regionLabel = project
    ? projectLabel(project)
    : projectId === null
      ? showcase
        ? "Showcase view"
        : "Project index"
      : "Project not found";

  return (
    <div
      ref={regionRef}
      role="region"
      aria-label={regionLabel}
      tabIndex={-1}
      onClickCapture={rememberOrigin}
      className="relative min-h-0 flex-1 overflow-y-auto pr-1 outline-none"
    >
      <div data-view-slot="">
        {indexModel && showcase && showcaseMode ? (
          <div data-immersive="" className="space-y-3">
            <div
              ref={showcaseHeaderRef}
              className="flex items-center justify-between gap-3"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted">
                {showcaseMode === "explorer" ? "Showcase" : "Immersive"}
              </p>
              <button
                type="button"
                onClick={() => setWantsShowcase(false)}
                className={BACK_BUTTON}
              >
                {showcaseMode === "explorer"
                  ? "Browse all projects"
                  : "Exit immersive"}
              </button>
            </div>
            <ProjectShowcase
              mode={showcaseMode}
              height={
                fill
                  ? `${fill}px`
                  : `clamp(${SHOWCASE_MIN_HEIGHT}px, 56dvh, 480px)`
              }
              onSelectProject={(id) => onSelectProject?.(id)}
              onLaunchLive={onLaunchLive}
              onInspect={onInspect}
              onBrowseAll={() => setWantsShowcase(false)}
            />
          </div>
        ) : indexModel ? (
          <div className="space-y-3">
            {showcaseMode ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setWantsShowcase(true)}
                  className={BACK_BUTTON}
                >
                  {showcaseMode === "explorer"
                    ? discovery
                      ? "Visual showcase"
                      : "Back to showcase"
                    : "Immersive"}
                </button>
              </div>
            ) : null}
            <div className="flex items-center gap-2">
              <input
                type="search"
                aria-label="Filter projects"
                placeholder="Name, version or technology"
                value={filter}
                onChange={(event) =>
                  change({ ...search, query: event.target.value })
                }
                className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/20 bg-transparent px-3 text-base text-observatory-ink"
              />
              {(filter || search.tags.length > 0) && (
                <button
                  type="button"
                  className={BACK_BUTTON}
                  onClick={() => change(emptyDiscovery)}
                >
                  Clear
                </button>
              )}
            </div>
            {discovery && <TechnologyFilters {...discovery} />}
            <span
              role="status"
              className={
                indexModel.total && !discovery
                  ? "sr-only"
                  : "block text-sm text-observatory-muted"
              }
            >
              {indexModel.total
                ? indexModel.total + " matching projects"
                : "No matching projects. Try a different name or clear the filter."}
            </span>
            <ProjectIndex
              model={indexModel}
              onOpenProject={(id) => onSelectProject?.(id)}
            />
          </div>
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
                    onClick={() => {
                      if (!project) setWantsShowcase(false);
                      close(onShowIndex);
                    }}
                    className={BACK_BUTTON}
                  >
                    ← All projects
                  </button>
                ) : null}
                {project ? (
                  <CopyProjectLink key={project.id} id={project.id} />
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
                  onInspect && projectId
                    ? () => onInspect(projectId)
                    : undefined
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
    </div>
  );
}
