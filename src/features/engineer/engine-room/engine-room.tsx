"use client";

import { useState } from "react";
import { buildEvolutionChain } from "@/features/projects/evolution";
import { projectLabel } from "@/features/projects/portfolio";
import { InvestigationPanel } from "./investigation-panel";
import { investigationsFor } from "./investigations";
import {
  engineRoomSources,
  inspect,
  LEVELS,
  patternLinks,
  type EngineRoomSources,
} from "./model";
import { back, go, start } from "./navigation";
import { choice, focus } from "./styles";

export function EngineRoom({
  sources = engineRoomSources,
  initialProjectId,
}: {
  sources?: EngineRoomSources;
  initialProjectId?: string;
}) {
  const projects = sources.getProjects();
  const [nav, setNav] = useState(() =>
    start(initialProjectId ?? projects[0]?.id ?? ""),
  );
  const { projectId, level } = nav.place;
  const found = projects.find((item) => item.id === projectId);
  const project = found ?? projects[0];
  if (!project)
    return (
      <p className="p-4 text-observatory-muted">
        The registry has no projects to inspect.
      </p>
    );

  const jump = (to: { projectId?: string; level?: (typeof LEVELS)[number] }) =>
    setNav((current) => go(current, to, { record: true }));
  const previous = nav.trail[nav.trail.length - 1];
  const previousProject = previous && sources.getProject(previous.projectId);
  const entries = inspect(project, level, sources);
  const chain = buildEvolutionChain(project, sources);
  const investigations = investigationsFor(project.id);

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 text-observatory-ink sm:p-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold">Engine Room</h2>
        <p className="text-sm text-observatory-muted">
          Each record is labelled only as far as its source supports. Nothing
          here is live telemetry.
        </p>
        <label className="block text-sm">
          Project{" "}
          <select
            value={project.id}
            onChange={(event) => jump({ projectId: event.target.value })}
            className={`rounded-md border border-white/10 bg-observatory-elevated p-2 ${focus}`}
          >
            {projects.map((item) => (
              <option key={item.id} value={item.id}>
                {projectLabel(item)}
              </option>
            ))}
          </select>
        </label>
        {!found && (
          <p role="status" className="text-sm text-observatory-chaos">
            No project with the id &ldquo;{projectId}&rdquo; is in the registry.
            Showing {projectLabel(project)} instead.
          </p>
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
          <article
            key={entry.id}
            className="rounded-observatory bg-observatory-panel p-4"
          >
            <p
              className={`text-xs ${entry.basis === "Observed" ? "text-observatory-cyan" : "text-observatory-muted"}`}
            >
              {entry.basis}
            </p>
            <h3 className="font-medium">{entry.title}</h3>
            <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
              {entry.fields.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-observatory-muted">{label}</dt>
                  <dd
                    className={
                      value ? "break-words" : "italic text-observatory-muted"
                    }
                  >
                    {value || "Not recorded"}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </section>

      <section
        aria-label="Investigations"
        className="space-y-3 border-t border-white/10 pt-4"
      >
        <h3 className="font-medium">Investigations</h3>
        {investigations.length === 0 ? (
          <p className="rounded-observatory border border-dashed border-white/20 p-4 text-sm text-observatory-muted">
            No investigation has been written for {projectLabel(project)} yet.
          </p>
        ) : (
          investigations.map((item) => (
            <InvestigationPanel
              key={item.id}
              investigation={item}
              projectName={projectLabel(project)}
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
    </div>
  );
}
