"use client";
import React, { useState } from "react";
import { getProjects, getProject } from "@/data/registry/store";
import { projectLabel } from "@/features/projects/portfolio";
import { ModalOverlay } from "@/components/shell/modal-overlay";
import { useSheetHistory } from "@/components/shell/use-sheet-history";

export type Discovery = { query: string; tags: string[] };
export const emptyDiscovery: Discovery = { query: "", tags: [] };
export type SearchProps = {
  value: Discovery;
  change: (next: Discovery) => void;
};
export function matchesDiscovery(
  record: ReturnType<typeof getProjects>[number],
  { query, tags }: Discovery,
) {
  const stack = record.technologies ?? [];
  return (
    tags.every((tag) => stack.includes(tag)) &&
    [projectLabel(record), record.id, ...stack].some((v) =>
      v.toLowerCase().includes(query.trim().toLowerCase()),
    )
  );
}
const button =
  "min-h-11 rounded-xl border border-white/20 px-3 py-2 text-sm text-observatory-ink focus-visible:outline focus-visible:outline-violet-300";
const active = " aria-pressed:border-violet-300 aria-pressed:bg-violet-400/20";
export function TechnologyFilters({ value, change }: SearchProps) {
  const [draft, setDraft] = useState<Discovery | null>(null);
  const close = useSheetHistory(
    "technologies",
    !!draft,
    () => setDraft(null),
    () => setDraft(value),
  );
  const tags = Array.from(
    new Set(getProjects().flatMap((p) => p.technologies ?? [])),
  ).sort();
  const count = draft
    ? getProjects().filter((p) => matchesDiscovery(p, draft)).length
    : 0;
  return (
    <div className="flex flex-wrap gap-2">
      <button className={button} onClick={() => setDraft(value)}>
        Technologies ({value.tags.length})
      </button>
      {value.tags.map((tag) => (
        <button
          key={tag}
          className={button}
          aria-label={"Remove " + tag}
          onClick={() =>
            change({ ...value, tags: value.tags.filter((t) => t !== tag) })
          }
        >
          {tag} ×
        </button>
      ))}
      {draft && (
        <ModalOverlay sheet title="Technologies" onClose={() => close()}>
          <p role="status" className="py-2 text-sm">
            {draft.tags.length} selected · {count} matching projects
          </p>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <button
                key={tag}
                className={button + active}
                aria-pressed={draft.tags.includes(tag)}
                onClick={() =>
                  setDraft({
                    ...draft,
                    tags: draft.tags.includes(tag)
                      ? draft.tags.filter((t) => t !== tag)
                      : [...draft.tags, tag],
                  })
                }
              >
                {tag}
              </button>
            ))}
          </div>
          <div className="sticky bottom-0 flex flex-wrap gap-2 bg-observatory-panel py-2">
            <button className={button} onClick={() => setDraft(emptyDiscovery)}>
              Clear filters
            </button>
            <button
              className={button + " bg-violet-400/20"}
              onClick={() => close(() => change(draft))}
            >
              Show results ({count})
            </button>
          </div>
        </ModalOverlay>
      )}
    </div>
  );
}
const trail = ["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"];
export function CompactExplorer({
  value,
  change,
  open,
  browse,
  last,
  journey,
}: SearchProps & {
  open: (id: string) => void;
  browse: () => void;
  last: string | null;
  journey: () => void;
}) {
  const current = last && trail.includes(last) ? last : trail[2];
  const panel =
    "rounded-2xl border border-white/15 bg-observatory-panel/95 p-4 space-y-3";
  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-24 text-observatory-ink [overflow-wrap:anywhere]">
      <section
        className={
          panel + " bg-gradient-to-br from-violet-500/20 to-transparent"
        }
      >
        <p className="text-xs uppercase tracking-widest text-violet-200">
          Project trail · 3 stops
        </p>
        <h1 className="text-2xl font-semibold">How AquaVeda changed</h1>
        <button
          className={
            button + " w-full bg-violet-300 !text-slate-950 font-semibold"
          }
          onClick={() => open(current)}
        >
          {last && trail.includes(last)
            ? "Continue this trail"
            : "Explore the current build"}{" "}
          · v{getProject(current)?.version}
        </button>
        <ol className="divide-y divide-white/10">
          {trail.map((id) => {
            const p = getProject(id);
            if (!p) return null;
            return (
              <li key={id}>
                <button
                  className="w-full rounded-lg py-3 text-left"
                  aria-current={id === last ? "step" : undefined}
                  onClick={() => open(id)}
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-1">
                    <strong>{projectLabel(p)}</strong>
                    <span className="text-xs capitalize text-violet-200">
                      {p.status.toLowerCase()} ·{" "}
                      {(p.deploymentStatus ?? "Deployment unknown")
                        .toLowerCase()
                        .replaceAll("_", " ")}
                    </span>
                  </span>
                  <span className="block text-sm text-observatory-muted">
                    {p.summary}
                  </span>
                  <span className="block text-xs text-violet-200">
                    Source · {p.repository?.repo ?? "Project registry"}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      <section className={panel}>
        <h2 className="text-lg font-semibold">Discover</h2>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            browse();
          }}
        >
          <input
            type="search"
            className="min-h-11 w-32 min-w-0 flex-1 rounded-xl border border-white/20 bg-transparent px-3 text-base"
            aria-label="Search projects"
            placeholder="Project or technology"
            value={value.query}
            onChange={(e) => change({ ...value, query: e.target.value })}
          />
          <button className={button}>Search projects</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {["React", "TypeScript", "Vite"].map((tag) => (
            <button
              className={button}
              key={tag}
              onClick={() => {
                change({ query: "", tags: [tag] });
                browse();
              }}
            >
              {tag}
            </button>
          ))}
        </div>
        <button className={button + " w-full"} onClick={journey}>
          Read the Journey · 8 chapters
        </button>
      </section>
    </div>
  );
}
