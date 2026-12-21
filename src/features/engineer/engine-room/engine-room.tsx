"use client";

import { useEffect, useRef, useState } from "react";
import type { AppIntent } from "@/components/shell/apps/contract";
import { buildEvolutionChain } from "@/features/projects/evolution";
import { projectLabel } from "@/features/projects/portfolio";
import { EntryCard } from "./entry-card";
import { intentKey, placeForIntent } from "./intent";
import { InvestigationPanel } from "./investigation/panel";
import { INVESTIGATIONS, investigationsFor } from "./investigation/registry";
import { jsonForScript } from "./investigation/machine";
import {
  engineRoomSources,
  inspect,
  inspectionRecord,
  LEVELS,
  patternLinks,
  type EngineRoomSources,
} from "./model";
import { back, go, start } from "./navigation";
import { ModuleMapView } from "./module-map/module-map-view";
import { moduleMapsFor } from "./module-map/registry";
import type { ModuleMap } from "./module-map/types";
import { choice, focus } from "./styles";
import { getTheme, themesFor } from "./themes/content";
import { ThemeDetail, ThemeIndex } from "./themes/theme-view";
import { compareVersions } from "./versions";

export interface EngineRoomProps {
  sources?: EngineRoomSources;
  /** Where to start when nothing in the shell asks for a place. */
  initialProjectId?: string;
  /** What the shell last pointed this app at. */
  intent?: AppIntent | null;
  /** Reports the place and question so the shell can restore them. */
  onNavigate?: (intent: AppIntent) => void;
  /** Opens the project in the shared Projects window. */
  onOpenProject?: (projectId: string) => void;
}

export function EngineRoom({
  sources = engineRoomSources,
  initialProjectId,
  intent = null,
  onNavigate,
  onOpenProject,
}: EngineRoomProps) {
  const projects = sources.getProjects();
  // The landing follows the authored order of investigations, not the order
  // of the registry, so adding one never changes where the room opens.
  const firstWithInvestigation = INVESTIGATIONS.map((item) =>
    projects.find((project) => project.id === item.projectId),
  ).find((project) => project !== undefined);
  const [landedByDefault] = useState(
    () => !initialProjectId && !placeForIntent(intent, sources),
  );
  const [nav, setNav] = useState(() => {
    const requested = placeForIntent(intent, sources)?.place;
    return start(
      requested?.projectId ??
        initialProjectId ??
        firstWithInvestigation?.id ??
        projects[0]?.id ??
        "",
      requested?.level,
    );
  });
  const investigationsRef = useRef<HTMLElement>(null);
  // Questions come first. A request for a project goes to that project.
  const [view, setView] = useState<"questions" | "project">(
    landedByDefault ? "questions" : "project",
  );
  // A remembered question that no longer exists falls back to the list.
  const mapRef = useRef<HTMLDivElement>(null);
  // Which map of a project is open, by its tab; unset means the overview.
  const [mapTab, setMapTab] = useState<Record<string, string>>({});
  const showMap = (map?: ModuleMap) => {
    if (map?.tab)
      setMapTab((current) => ({ ...current, [map.projectId]: map.tab! }));
    mapRef.current?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };
  const [cited, setCited] = useState<Record<string, string[]>>({});
  const [themeId, setThemeId] = useState<string | null>(
    () => getTheme(intent?.view ?? "")?.id ?? null,
  );
  // Focus follows the visitor's own moves between views, never the first paint.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    headingRef.current?.focus();
  }, [view, themeId]);

  // A new request from the shell moves the visitor; an echo of our own
  // navigation (same key) does not.
  const appliedKey = useRef(intentKey(intent));
  useEffect(() => {
    const key = intentKey(intent);
    if (key === appliedKey.current) return;
    appliedKey.current = key;
    const requested = placeForIntent(intent, sources);
    if (!requested) return;
    setView("project");
    setNav((current) =>
      go(
        current,
        requested.exact
          ? requested.place
          : { projectId: requested.place.projectId },
        { record: true },
      ),
    );
  }, [intent, sources]);

  const { projectId, level } = nav.place;
  const found = projects.find((item) => item.id === projectId);
  const project = found ?? projects[0];
  if (!project)
    return (
      <p className="p-4 text-observatory-muted">
        The registry has no projects to inspect.
      </p>
    );

  const report = (question: string | null, projectId?: string) =>
    onNavigate?.({
      ...(projectId && { target: { kind: "project", id: projectId } }),
      ...(question && { view: question }),
    });
  const jump = (to: {
    projectId?: string;
    level?: (typeof LEVELS)[number];
  }) => {
    setNav((current) => go(current, to, { record: true }));
    if (to.projectId && to.projectId !== project.id) {
      appliedKey.current = `project:${to.projectId}`;
      report(themeId, to.projectId);
    }
  };
  const previous = nav.trail[nav.trail.length - 1];
  const previousProject = previous && sources.getProject(previous.projectId);
  const entries = inspect(project, level, sources);
  const chain = buildEvolutionChain(project, sources);
  const comparison = compareVersions(project, sources);
  const investigations = investigationsFor(project.id);
  const moduleMaps = moduleMapsFor(project.id);
  const moduleMap =
    moduleMaps.find((item) => item.tab === mapTab[project.id]) ?? moduleMaps[0];
  const withInvestigations = projects.filter(
    (item) => investigationsFor(item.id).length > 0,
  );
  const theme = themeId ? getTheme(themeId) : undefined;
  const projectThemes = themesFor(project.id);
  const showQuestions = (id: string | null) => {
    moveFocus.current = true;
    setThemeId(id);
    setView("questions");
    // Forget the last request, so asking for that project again still works.
    appliedKey.current = "";
    report(id);
  };
  const showProject = (id: string) => {
    moveFocus.current = true;
    setView("project");
    setNav((current) => go(current, { projectId: id }, { record: true }));
    appliedKey.current = `project:${id}`;
    report(themeId, id);
  };
  const viewSwitch = (
    <div role="group" aria-label="Browse by" className="flex gap-2">
      <button
        type="button"
        aria-pressed={view === "questions"}
        onClick={() => showQuestions(themeId)}
        className={choice(view === "questions")}
      >
        By question
      </button>
      <button
        type="button"
        aria-pressed={view === "project"}
        onClick={() => showProject(project.id)}
        className={choice(view === "project")}
      >
        By project
      </button>
    </div>
  );

  const defaultOpenId =
    landedByDefault && project.id === firstWithInvestigation?.id
      ? investigations[0]?.id
      : undefined;

  if (view === "questions")
    return (
      <div
        data-engine-room="questions"
        className="mx-auto w-full min-w-0 max-w-3xl space-y-5 p-4 text-observatory-ink sm:p-6"
      >
        <header className="space-y-2">
          <h2 className="text-2xl font-semibold">Engine Room</h2>
          <p className="text-sm text-observatory-muted">
            Recurring engineering problems, and how different projects handle
            them. Nothing here is live telemetry.
          </p>
          {viewSwitch}
        </header>
        {theme ? (
          <ThemeDetail
            key={theme.id}
            theme={theme}
            headingRef={headingRef}
            onBack={() => showQuestions(null)}
            onSelectTheme={showQuestions}
            onInspect={showProject}
            onOpenProject={onOpenProject}
          />
        ) : (
          <ThemeIndex headingRef={headingRef} onSelect={showQuestions} />
        )}
      </div>
    );

  return (
    <div
      data-engine-room={project.id}
      className="mx-auto w-full min-w-0 max-w-3xl space-y-5 p-4 text-observatory-ink sm:p-6"
    >
      <header className="space-y-2">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className={`text-2xl font-semibold ${focus}`}
        >
          Engine Room
        </h2>
        <p className="text-sm text-observatory-muted">
          Each record is labelled only as far as its source supports. Nothing
          here is live telemetry.
        </p>
        {viewSwitch}
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            Project{" "}
            <select
              value={project.id}
              onChange={(event) => jump({ projectId: event.target.value })}
              className={`rounded-md border border-white/10 bg-observatory-elevated p-2 ${focus}`}
            >
              {projects.map((item) => {
                const n = investigationsFor(item.id).length;
                return (
                  <option key={item.id} value={item.id}>
                    {projectLabel(item)}
                    {n > 0 ? ` · ${n} investigation${n === 1 ? "" : "s"}` : ""}
                  </option>
                );
              })}
            </select>
          </label>
          {onOpenProject && (
            <button
              type="button"
              onClick={() => onOpenProject(project.id)}
              className={choice(false)}
            >
              Open {projectLabel(project)} in Projects
            </button>
          )}
          {investigations.length > 0 && (
            <button
              type="button"
              onClick={() =>
                investigationsRef.current?.scrollIntoView?.({
                  block: "start",
                })
              }
              className={choice(false)}
            >
              Jump to {investigations.length} investigation
              {investigations.length === 1 ? "" : "s"}
            </button>
          )}
        </div>
        {!found && (
          <p role="status" className="text-sm text-observatory-chaos">
            No project with the id &ldquo;{projectId}&rdquo; is in the registry.
            Showing {projectLabel(project)} instead.
          </p>
        )}
        {projectThemes.length > 0 && (
          <nav
            aria-label="Questions this project helps answer"
            className="flex flex-wrap gap-2"
          >
            {projectThemes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => showQuestions(item.id)}
                className={choice(false)}
              >
                {item.question}
              </button>
            ))}
          </nav>
        )}
        {previous && (
          <button
            type="button"
            onClick={() => setNav(back)}
            className={`${choice(false)} block`}
          >
            Back to{" "}
            {previousProject
              ? projectLabel(previousProject)
              : previous.projectId}{" "}
            · {previous.level}
          </button>
        )}
        {chain && (
          <nav aria-label="Versions" className="space-y-1">
            <p className="text-xs text-observatory-muted">
              Versions, same rung of the ladder
            </p>
            <ol className="flex flex-wrap gap-2">
              {chain.map((node) => (
                <li key={node.id}>
                  <button
                    type="button"
                    aria-current={node.isCurrent || undefined}
                    onClick={() => jump({ projectId: node.id })}
                    className={choice(node.isCurrent)}
                  >
                    {node.versionLabel} {node.statusLabel}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </header>

      {comparison && (
        <details
          open
          data-versions-compare
          className="rounded-observatory border border-white/10 p-3 text-sm"
        >
          <summary className="cursor-pointer font-medium">
            Compare versions, side by side
          </summary>
          <p className="mt-1 text-xs text-observatory-muted">
            Each column is that version&rsquo;s own record. Nothing is carried
            from one version to the next.
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left">
              <thead>
                <tr>
                  <th scope="col" className="p-2 text-observatory-muted">
                    <span className="sr-only">Field</span>
                  </th>
                  {comparison.columns.map((column) => (
                    <th
                      key={column.id}
                      scope="col"
                      data-version={column.id}
                      aria-current={column.isCurrent || undefined}
                      className={`p-2 ${column.isCurrent ? "text-observatory-cyan" : ""}`}
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparison.rows.map((row, index) => (
                  <tr key={row} className="border-t border-white/10 align-top">
                    <th
                      scope="row"
                      className="p-2 font-normal text-observatory-muted"
                    >
                      {row}
                    </th>
                    {comparison.columns.map((column) => {
                      const value = column.values[index];
                      return (
                        <td
                          key={column.id}
                          data-recorded={value ? "true" : "false"}
                          className={
                            value ? "p-2" : "p-2 italic text-observatory-muted"
                          }
                        >
                          {value ?? "Not recorded"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      {moduleMap && (
        <div ref={mapRef}>
          {moduleMaps.length > 1 && (
            <div
              role="group"
              aria-label="Module map of"
              className="mb-2 flex flex-wrap gap-2"
            >
              {moduleMaps.map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  aria-pressed={item === moduleMap}
                  onClick={() =>
                    setMapTab((current) => ({
                      ...current,
                      [project.id]: item.tab!,
                    }))
                  }
                  className={`${choice(item === moduleMap)} text-xs`}
                >
                  {item.tab}
                </button>
              ))}
            </div>
          )}
          <ModuleMapView
            key={moduleMap.tab ?? moduleMap.scope}
            map={moduleMap}
            citedHrefs={Object.values(cited).flat()}
          />
        </div>
      )}

      <nav aria-label="Inspection ladder">
        <ol className="grid gap-2 sm:grid-cols-5">
          {LEVELS.map((name, index) => (
            <li key={name} className="grid">
              <button
                type="button"
                aria-pressed={level === name}
                onClick={() =>
                  setNav((current) =>
                    go(current, { level: name }, { record: false }),
                  )
                }
                className={choice(level === name)}
              >
                {index + 1}. {name}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <section aria-label={level} className="space-y-3">
        {level === "History" &&
          (chain ? (
            <div className="space-y-2">
              <h3 className="font-medium">
                Recorded evolution (basis not recorded)
              </h3>
              <ol className="space-y-2">
                {chain.map((node) => (
                  <li key={node.id} className="grid">
                    <button
                      type="button"
                      aria-current={node.isCurrent || undefined}
                      onClick={() => jump({ projectId: node.id })}
                      className={choice(node.isCurrent)}
                    >
                      <strong className="block text-observatory-ink">
                        {node.versionLabel} {node.name}, {node.statusLabel}
                      </strong>
                      {node.summary}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p className="text-sm text-observatory-muted">
              No earlier or later version is recorded.
            </p>
          ))}

        {entries.length === 0 && (
          <p className="rounded-observatory border border-dashed border-white/20 p-4 text-sm text-observatory-muted">
            No {level === "History" ? "observations" : level.toLowerCase()} are
            recorded for this version. That does not mean there were none.
          </p>
        )}
        {entries.map((entry) => (
          <EntryCard key={entry.id} entry={entry} />
        ))}
      </section>

      <section
        ref={investigationsRef}
        aria-label="Investigations"
        className="space-y-3 border-t border-white/10 pt-4"
      >
        <h3 className="font-medium">Investigations</h3>
        {investigations.length === 0 ? (
          <div className="space-y-2">
            <p className="rounded-observatory border border-dashed border-white/20 p-4 text-sm text-observatory-muted">
              No investigation has been written for {projectLabel(project)} yet.
            </p>
            {INVESTIGATIONS.length > 0 && (
              <p className="flex flex-wrap items-center gap-2 text-xs text-observatory-muted">
                Written so far:
                {withInvestigations.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => jump({ projectId: item.id })}
                    className={choice(false)}
                  >
                    {projectLabel(item)}
                  </button>
                ))}
              </p>
            )}
          </div>
        ) : (
          investigations.map((item) => (
            <InvestigationPanel
              key={`${project.id}:${item.id}`}
              investigation={item}
              projectName={projectLabel(project)}
              defaultOpen={item.id === defaultOpenId}
              moduleMaps={moduleMaps}
              onShowMap={showMap}
              onCitedChange={(hrefs) =>
                setCited((before) =>
                  before[item.id]?.join() === hrefs.join()
                    ? before
                    : { ...before, [item.id]: hrefs },
                )
              }
            />
          ))
        )}
      </section>

      <section
        aria-label="Patterns"
        className="space-y-3 border-t border-white/10 pt-4"
      >
        <h3 className="font-medium">Patterns across projects</h3>
        {sources.getPatterns().map((pattern) => {
          const links = patternLinks(pattern, sources);
          return (
            <div key={pattern.id} className="space-y-2 text-sm">
              <p>
                <strong>{pattern.name}.</strong>{" "}
                {pattern.thesis ?? pattern.statement}
              </p>
              {!links.some((link) => link.level !== "Structure") && (
                <p className="text-observatory-chaos">
                  Unresolved: no supporting evidence is linked, so treat this as
                  a candidate.
                </p>
              )}
              {links.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {links.map((link) => (
                    <li key={link.label}>
                      <button
                        type="button"
                        onClick={() => {
                          jump({
                            projectId: link.projectId,
                            level: link.level,
                          });
                        }}
                        className={choice(false)}
                      >
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      <script
        type="application/json"
        data-engine-room-record={project.id}
        dangerouslySetInnerHTML={{
          __html: jsonForScript(inspectionRecord(project, sources)),
        }}
      />
    </div>
  );
}
