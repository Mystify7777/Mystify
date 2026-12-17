import React from "react";
import { MODE_ACCENT } from "@/features/projects/accent";
import { FeaturedCard } from "@/features/projects/featured-card";
import type {
  IndexEntry,
  IndexGroup,
  ProjectIndexModel,
} from "@/features/projects/index-model";

interface ProjectIndexProps {
  model: ProjectIndexModel;
  /** Navigation only: the shell decides what opening a project means. */
  onOpenProject: (projectId: string) => void;
}

function EntryButton({
  entry,
  mode,
  onOpenProject,
}: {
  entry: IndexEntry;
  mode: ProjectIndexModel["mode"];
  onOpenProject: (projectId: string) => void;
}) {
  const accent = MODE_ACCENT[mode];
  const nameId = `project-index-${entry.id}-name`;
  const signalId = `project-index-${entry.id}-signal`;
  const identityId = `project-index-${entry.id}-identity`;
  const statusId = `project-index-${entry.id}-status`;
  const deploymentId = `project-index-${entry.id}-deployment`;

  return (
    <button
      type="button"
      data-project-entry={entry.id}
      aria-labelledby={nameId}
      aria-describedby={[
        signalId,
        entry.engineeringIdentity ? identityId : null,
        statusId,
        deploymentId,
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={() => onOpenProject(entry.id)}
      className="block w-full rounded-xl border border-white/10 p-4 text-left transition duration-observatory ease-observatory hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber"
    >
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-observatory-muted">
        <span id={nameId} className="text-observatory-ink">
          {entry.label}
        </span>
        <span id={statusId} className={accent.text}>
          {entry.statusLabel}
        </span>
        <span id={deploymentId}>{entry.deployment}</span>
      </span>

      <span
        id={signalId}
        className="mt-2 block text-base leading-6 text-observatory-ink"
      >
        {entry.entryQuestion ?? entry.summary}
      </span>

      {entry.engineeringIdentity ? (
        <span
          id={identityId}
          className={`mt-1 block font-mono text-xs ${accent.text}`}
        >
          {entry.engineeringIdentity}
        </span>
      ) : null}

      {entry.identifier ? (
        <span className="mt-2 block font-mono text-[10px] text-observatory-muted">
          {entry.identifier} · {entry.typeCode}
        </span>
      ) : null}
    </button>
  );
}

function Group({
  group,
  mode,
  onOpenProject,
}: {
  group: IndexGroup;
  mode: ProjectIndexModel["mode"];
  onOpenProject: (projectId: string) => void;
}) {
  if (!group.connected) {
    return (
      <li data-group={group.id}>
        <EntryButton
          entry={group.entries[0]}
          mode={mode}
          onOpenProject={onOpenProject}
        />
      </li>
    );
  }

  const labelId = `project-index-${group.id}-label`;

  return (
    <li data-group={group.id} data-connected="true">
      <p
        id={labelId}
        className="mb-2 font-mono text-[11px] text-observatory-muted"
      >
        {group.label} · {group.entries.length} versions
      </p>
      <ol
        aria-labelledby={labelId}
        className="space-y-2 border-l border-white/15 pl-4"
      >
        {group.entries.map((entry, index) => (
          <li key={entry.id}>
            <EntryButton
              entry={entry}
              mode={mode}
              onOpenProject={onOpenProject}
            />
            {index < group.entries.length - 1 ? (
              <span
                aria-hidden="true"
                className="ml-2 mt-1 block font-mono text-xs text-observatory-muted"
              >
                ↓
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </li>
  );
}

/**
 * The portfolio index: every registry project, grouped by the locked
 * taxonomy, scanned by entry question and engineering identity (Recruiter
 * leads with featured cards in plain language instead). It lists and
 * links projects and never renders their content; opening one hands its id to
 * the shared Project View Engine.
 */
export function ProjectIndex({ model, onOpenProject }: ProjectIndexProps) {
  return (
    <div data-view="index" data-mode={model.mode} className="space-y-6">
      <header>
        <h2 className="text-2xl font-medium tracking-tight text-observatory-ink">
          Projects
        </h2>
        <p className="mt-1 font-mono text-[11px] text-observatory-muted">
          {model.total} {model.total === 1 ? "project" : "projects"}
        </p>
      </header>

      {model.featured.length > 0 ? (
        <section aria-labelledby="project-index-featured">
          <h3
            id="project-index-featured"
            className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted"
          >
            Featured
          </h3>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
            {model.featured.map((entry) => (
              <li key={entry.id}>
                <FeaturedCard entry={entry} onOpenProject={onOpenProject} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {model.sections.map((section) => {
        const headingId = `project-index-${section.tier ?? "ungrouped"}`;

        return (
          <section
            key={section.tier ?? "ungrouped"}
            aria-labelledby={section.label ? headingId : undefined}
            aria-label={section.label ? undefined : "More projects"}
            data-tier={section.tier ?? "none"}
          >
            {section.label ? (
              <h3
                id={headingId}
                className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted"
              >
                {section.label}
                <span className="ml-2 normal-case tracking-normal">
                  {section.count}
                </span>
              </h3>
            ) : null}
            <ul className="space-y-3">
              {section.groups.map((group) => (
                <Group
                  key={group.id}
                  group={group}
                  mode={model.mode}
                  onOpenProject={onOpenProject}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
