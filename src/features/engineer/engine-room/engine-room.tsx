"use client";

import { useState } from "react";
import { buildEvolutionChain } from "@/features/projects/evolution";
import { engineRoomSources, inspect, LEVELS, patternLinks, type EngineRoomSources, type Level } from "./model";

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-cyan";
const choice = (active: boolean) =>
  `rounded-md border px-3 py-2 text-left text-sm ${focus} ${
    active ? "border-observatory-cyan bg-observatory-cyan/10" : "border-white/10 text-observatory-muted"
  }`;

export function EngineRoom({
  sources = engineRoomSources,
  initialProjectId,
}: {
  sources?: EngineRoomSources;
  initialProjectId?: string;
}) {
  const projects = sources.getProjects();
  const [projectId, setProjectId] = useState(initialProjectId);
  const [level, setLevel] = useState<Level>("Structure");
  const project = projects.find((item) => item.id === projectId) ?? projects[0];
  if (!project) return <p className="p-4 text-observatory-muted">The registry has no projects to inspect.</p>;

  const entries = inspect(project, level, sources);
  const chain = level === "History" ? buildEvolutionChain(project, sources) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 text-observatory-ink sm:p-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold">Engine Room</h2>
        <p className="text-sm text-observatory-muted">
          Each record is labelled only as far as its source supports. Nothing here is live telemetry.
        </p>
        <label className="block text-sm">
          Project{" "}
          <select
            value={project.id}
            onChange={(event) => setProjectId(event.target.value)}
            className={`rounded-md border border-white/10 bg-observatory-elevated p-2 ${focus}`}
          >
            {projects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.version === undefined ? item.name : `${item.name} v${item.version}`}
              </option>
            ))}
          </select>
        </label>
      </header>

      <nav aria-label="Inspection ladder">
        <ol className="grid gap-2 sm:grid-cols-5">
          {LEVELS.map((name, index) => (
            <li key={name} className="grid">
              <button type="button" aria-pressed={level === name} onClick={() => setLevel(name)} className={choice(level === name)}>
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
              <h3 className="font-medium">Recorded evolution (basis not recorded)</h3>
              <ol className="space-y-2">
                {chain.map((node) => (
                  <li key={node.id} className="grid">
                    <button type="button" aria-current={node.isCurrent || undefined} onClick={() => setProjectId(node.id)} className={choice(node.isCurrent)}>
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
            <p className="text-sm text-observatory-muted">No earlier or later version is recorded.</p>
          ))}

        {entries.length === 0 && (
          <p className="rounded-observatory border border-dashed border-white/20 p-4 text-sm text-observatory-muted">
            No {level === "History" ? "observations" : level.toLowerCase()} are recorded for this version. That does not
            mean there were none.
          </p>
        )}
        {entries.map((entry) => (
          <article key={entry.id} className="rounded-observatory bg-observatory-panel p-4">
            <p className={`text-xs ${entry.basis === "Observed" ? "text-observatory-cyan" : "text-observatory-muted"}`}>
              {entry.basis}
            </p>
            <h3 className="font-medium">{entry.title}</h3>
            <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
              {entry.fields.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-observatory-muted">{label}</dt>
                  <dd className={value ? "break-words" : "italic text-observatory-muted"}>{value || "Not recorded"}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </section>

      <section aria-label="Patterns" className="space-y-3 border-t border-white/10 pt-4">
        <h3 className="font-medium">Patterns across projects</h3>
        {sources.getPatterns().map((pattern) => {
          const links = patternLinks(pattern, sources);
          return (
            <div key={pattern.id} className="space-y-2 text-sm">
              <p>
                <strong>{pattern.name}.</strong> {pattern.thesis ?? pattern.statement}
              </p>
              {!links.some((link) => link.level !== "Structure") && (
                <p className="text-observatory-chaos">
                  Unresolved: no supporting evidence is linked, so treat this as a candidate.
                </p>
              )}
              {links.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {links.map((link) => (
                    <li key={link.label}>
                      <button
                        type="button"
                        onClick={() => {
                          setProjectId(link.projectId);
                          setLevel(link.level);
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
