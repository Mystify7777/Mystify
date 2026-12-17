import React from "react";
import { MODE_ACCENT } from "@/features/projects/accent";
import type { FeaturedEntry } from "@/features/projects/index-model";

const ACTION =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition duration-observatory ease-observatory hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber [@media(pointer:coarse)]:min-h-11";

/**
 * One featured project, readable without opening it: what it is, where it
 * stands, the owner's part in it and where to check. A link with nothing
 * behind it is left out.
 */
export function FeaturedCard({
  entry,
  onOpenProject,
}: {
  entry: FeaturedEntry;
  onOpenProject: (projectId: string) => void;
}) {
  const accent = MODE_ACCENT.recruiter;
  const external = { target: "_blank", rel: "noopener noreferrer" } as const;

  return (
    <div
      data-featured={entry.id}
      className="flex h-full flex-col gap-3 rounded-xl border border-white/10 p-4"
    >
      <header className="space-y-1">
        <h4 className="text-base text-observatory-ink">{entry.label}</h4>
        <p className="flex flex-wrap gap-x-3 font-mono text-[11px] text-observatory-muted">
          <span className={accent.text}>{entry.statusLabel}</span>
          <span>{entry.deployment}</span>
        </p>
      </header>

      <p className="text-sm leading-6 text-observatory-ink">{entry.summary}</p>

      {entry.role ? (
        <p className="text-sm leading-6 text-observatory-muted">
          <span className="mr-2 font-mono text-[11px] uppercase tracking-[0.16em]">
            My role
          </span>
          {entry.role}
        </p>
      ) : null}

      {entry.technologies.length > 0 ? (
        <p className="font-mono text-[11px] leading-5 text-observatory-muted">
          {entry.technologies.join(" · ")}
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        {entry.liveUrl ? (
          <a
            href={entry.liveUrl}
            {...external}
            aria-label={`Live demo of ${entry.label} (new tab)`}
            className={`${ACTION} ${accent.border} ${accent.text}`}
          >
            Live demo <span aria-hidden="true">↗</span>
          </a>
        ) : null}
        {entry.repository ? (
          <a
            href={entry.repository.url}
            {...external}
            aria-label={`${entry.repository.label} repository for ${entry.label} (new tab)`}
            className={`${ACTION} border-white/15 text-observatory-ink`}
          >
            {entry.repository.label} <span aria-hidden="true">↗</span>
          </a>
        ) : null}
        <button
          type="button"
          data-project-entry={entry.id}
          aria-label={`Project details: ${entry.label}`}
          onClick={() => onOpenProject(entry.id)}
          className={`${ACTION} border-white/15 text-observatory-ink`}
        >
          Project details
        </button>
      </div>
    </div>
  );
}
