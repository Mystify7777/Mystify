import React from "react";
import { investigationsFor } from "@/features/engineer/engine-room/investigation/registry";
import { MODE_ACCENT } from "@/features/projects/accent";

interface InvestigationCalloutProps {
  projectId: string;
  /** Opens the Engine Room on this project. Omitted: the card is read-only. */
  onOpen?: () => void;
}

/**
 * Engineer's lead into a project: the question an authored investigation
 * asks and what it rests on. Every figure is counted from the investigation
 * itself. A project without one shows nothing here.
 */
export function InvestigationCallout({
  projectId,
  onOpen,
}: InvestigationCalloutProps) {
  const investigations = investigationsFor(projectId);
  if (investigations.length === 0) return null;
  const accent = MODE_ACCENT.engineer;

  return (
    <section aria-label="Investigations" className="space-y-3">
      {investigations.map((item) => (
        <div
          key={item.id}
          data-investigation={item.id}
          className={`space-y-2 rounded-xl border bg-white/[0.03] p-4 ${accent.border}`}
        >
          <p
            className={`font-mono text-[11px] uppercase tracking-[0.16em] ${accent.text}`}
          >
            Investigation
          </p>
          <h3 className="text-base font-medium text-observatory-ink">
            {item.title}
          </h3>
          <p className="text-sm leading-6 text-observatory-ink/90">
            {item.question}
          </p>
          <p className="font-mono text-[11px] text-observatory-muted">
            {item.steps.length} steps · {item.model.scenarios.length} modeled
            cases · {item.limits.length} stated limits · read at{" "}
            {item.source.revision.slice(0, 7)}
          </p>
          {onOpen ? (
            <button
              type="button"
              onClick={onOpen}
              className="rounded-observatory border border-white/15 px-3 py-1.5 text-xs text-observatory-ink transition duration-observatory ease-observatory hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber"
            >
              Read “{item.title}” in the Engine Room
            </button>
          ) : null}
        </div>
      ))}
    </section>
  );
}
