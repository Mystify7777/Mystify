"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import {
  BROWSE_MODES,
  EMPTY_FILTERS,
  groupProjects,
  type BrowseMode,
  buildExplorerProjects,
  buildFacets,
  buildRelated,
  filterProjects,
  hasActiveFilters,
  techKey,
  toggleValue,
  type ExplorerFilters,
} from "@/features/explorer/explorer-model";
import {
  ACCENT,
  CHIP_BASE,
  CHIP_OFF,
  CHIP_ON,
  FOCUS,
} from "@/features/explorer/explorer-styles";
import { FilterPanel } from "@/features/explorer/filter-panel";
import { ProjectCard } from "@/features/explorer/project-card";
import { ProjectInspector } from "@/features/explorer/project-inspector";
import { pluralize } from "@/features/projects/format";
import {
  registrySources,
  type ProjectViewSources,
} from "@/features/projects/sources";

export interface ExplorerExperienceProps {
  /** Defaults to the canonical registry; injectable for tests and previews. */
  projects?: readonly ProjectRecord[];
  sources?: Pick<ProjectViewSources, "getProject">;
  /** Optionally start with a project's inspector open. */
  initialProjectId?: string | null;
  /**
   * Navigation only. When omitted, Explorer offers no "open" action, so the
   * feature works standalone until the shell decides what opening means.
   */
  onOpenProject?: (projectId: string) => void;
}

/**
 * Explorer: discovery by browsing and filtering the shared registry. It reads
 * the same project records as every other mode and keeps its own state local
 * (nothing is persisted and nothing is sent anywhere).
 */
export function ExplorerExperience({
  projects: projectRecords,
  sources = registrySources,
  initialProjectId = null,
  onOpenProject,
}: ExplorerExperienceProps) {
  const records = projectRecords ?? getProjects();
  const projects = useMemo(
    () => buildExplorerProjects(records, sources),
    [records, sources],
  );

  const [filters, setFilters] = useState<ExplorerFilters>(EMPTY_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(initialProjectId);

  const [browse, setBrowse] = useState<BrowseMode>("all");

  const [showFilters, setShowFilters] = useState(false);

  const results = useMemo(
    () => filterProjects(projects, filters),
    [projects, filters],
  );
  const facets = useMemo(
    () => buildFacets(projects, filters),
    [projects, filters],
  );
  const groups = useMemo(
    () => groupProjects(results, browse),
    [results, browse],
  );
  const selected = projects.find((project) => project.id === selectedId);
  const related = useMemo(
    () => (selected ? buildRelated(selected, projects) : null),
    [selected, projects],
  );

  // Move focus into the inspector when the selection changes, but never on
  // first render, so opening the window does not steal focus. Closing returns
  // focus to the card the visitor opened it from.
  const rootRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const originRef = useRef<string | null>(null);
  const restoreFocusRef = useRef<string | null>(null);
  const originElementRef = useRef<Element | null>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (selectedId) {
      headingRef.current?.focus();
      return;
    }
    const target = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (!target) return;
    const root = rootRef.current;
    // The same project can be listed twice, so prefer the exact card used.
    const used = originElementRef.current;
    const exact =
      used?.isConnected && used.getAttribute("data-explorer-card") === target
        ? (used as HTMLElement)
        : null;
    const originCard =
      exact ??
      [
        ...(root?.querySelectorAll<HTMLElement>("[data-explorer-card]") ?? []),
      ].find((node) => node.getAttribute("data-explorer-card") === target);
    // If filters have since hidden that card, fall back to the search field
    // rather than dropping focus to the page.
    (
      originCard ?? root?.querySelector<HTMLElement>("#explorer-search")
    )?.focus();
  }, [selectedId]);

  const patch = (next: Partial<ExplorerFilters>) =>
    setFilters((current) => ({ ...current, ...next }));
  const clear = () => setFilters(EMPTY_FILTERS);

  /** Choosing a related project must never land on a hidden one. */
  const select = (projectId: string) => {
    if (!results.some((project) => project.id === projectId)) clear();
    setSelectedId(projectId);
  };

  const selectFromCard = (projectId: string) => {
    originRef.current = projectId;
    originElementRef.current = document.activeElement;
    select(projectId);
  };

  const closeInspector = () => {
    restoreFocusRef.current = originRef.current ?? selectedId;
    setSelectedId(null);
  };

  const filterByTechnology = (technology: string) => {
    const key = techKey(technology);
    setFilters((current) =>
      current.technologies.includes(key)
        ? current
        : { ...current, technologies: [...current.technologies, key] },
    );
  };

  const filtered = hasActiveFilters(filters);

  return (
    <div
      ref={rootRef}
      data-explorer
      className="space-y-5 p-4 text-observatory-ink sm:p-6"
    >
      <header>
        <p
          className={`font-mono text-[11px] uppercase tracking-wider ${ACCENT.text}`}
        >
          Explorer
        </p>
        <h1 className="mt-1 text-xl font-semibold">
          Browse the work by what it is and what it&rsquo;s built with
        </h1>
        <p className="mt-1 text-sm text-observatory-muted">
          Filter by kind, status or technology, follow a project&rsquo;s version
          history, or see which projects share tools.
        </p>
      </header>

      {projects.length === 0 ? (
        <p
          role="status"
          data-explorer-empty="registry"
          className="rounded-xl border border-dashed border-white/15 p-6 text-sm text-observatory-muted"
        >
          There are no projects in the registry yet.
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <div className="space-y-3">
            <button
              type="button"
              aria-expanded={showFilters}
              onClick={() => setShowFilters(!showFilters)}
              className={`${CHIP_BASE} ${showFilters ? CHIP_ON : CHIP_OFF} lg:hidden`}
            >
              Search and filters{filtered ? " (active)" : ""}
            </button>
            <div className={showFilters ? undefined : "hidden lg:block"}>
              <FilterPanel
                filters={filters}
                facets={facets}
                onQueryChange={(query) => patch({ query })}
                onToggleType={(value) =>
                  patch({ types: toggleValue(filters.types, value) })
                }
                onToggleStatus={(value) =>
                  patch({ statuses: toggleValue(filters.statuses, value) })
                }
                onToggleTechnology={(key) =>
                  patch({
                    technologies: toggleValue(filters.technologies, key),
                  })
                }
                onToggleEvolved={() =>
                  patch({ evolvedOnly: !filters.evolvedOnly })
                }
                onClear={clear}
              />
            </div>
          </div>

          <div className="min-w-0 space-y-5">
            <p
              role="status"
              aria-live="polite"
              className="font-mono text-[11px] text-observatory-muted"
            >
              {filtered
                ? `${results.length} of ${pluralize(projects.length, "project")}`
                : pluralize(projects.length, "project")}
            </p>

            <div
              role="group"
              aria-label="Browse by"
              className="flex flex-wrap gap-2"
            >
              {BROWSE_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  aria-pressed={browse === mode.value}
                  onClick={() => setBrowse(mode.value)}
                  className={`${CHIP_BASE} ${browse === mode.value ? CHIP_ON : CHIP_OFF}`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {selected && related ? (
              <ProjectInspector
                project={selected}
                related={related}
                headingRef={headingRef}
                onSelectProject={select}
                onFilterTechnology={filterByTechnology}
                onOpenProject={onOpenProject}
                onClose={closeInspector}
              />
            ) : null}

            {results.length === 0 ? (
              <div
                data-explorer-empty="filters"
                className="rounded-xl border border-dashed border-white/15 p-6"
              >
                <p className="text-sm text-observatory-ink">
                  No projects match these filters.
                </p>
                <p className="mt-1 text-xs text-observatory-muted">
                  Projects without recorded technologies can&rsquo;t match a
                  technology filter. Try removing a filter.
                </p>
                <button
                  type="button"
                  onClick={clear}
                  className={`mt-3 rounded-lg border px-3 py-1.5 font-mono text-[11px] text-observatory-ink hover:bg-white/5 ${ACCENT.border} ${FOCUS}`}
                >
                  Clear filters
                </button>
              </div>
            ) : groups.length === 0 ? (
              <p className="text-sm text-observatory-muted">
                No matching project has a recorded version history.
              </p>
            ) : (
              groups.map((group) => {
                const cards = (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {group.projects.map((project) => (
                      <ProjectCard
                        key={project.id}
                        idScope={group.key}
                        project={project}
                        selected={project.id === selectedId}
                        onSelect={selectFromCard}
                      />
                    ))}
                  </ul>
                );
                const heading = group.label ? (
                  <h2 className="inline text-sm font-semibold">
                    {group.label}{" "}
                    <span className="font-normal text-observatory-muted">
                      ({group.projects.length} shown)
                    </span>
                  </h2>
                ) : null;
                return (
                  <section
                    key={group.key}
                    aria-label={group.label ?? undefined}
                    className="space-y-2"
                  >
                    {browse === "technology" ? (
                      <details open={groups.length === 1 || undefined}>
                        <summary
                          className={`cursor-pointer rounded-lg border border-white/10 px-3 py-3 ${FOCUS}`}
                        >
                          {heading}
                        </summary>
                        <div className="mt-2">{cards}</div>
                      </details>
                    ) : (
                      <>
                        {heading}
                        {cards}
                      </>
                    )}
                  </section>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
