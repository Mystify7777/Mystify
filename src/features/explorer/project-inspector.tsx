import React from "react";
import type { EvolutionNode } from "@/features/projects/evolution";
import type {
  ExplorerProject,
  RelatedModel,
} from "@/features/explorer/explorer-model";
import {
  ACCENT,
  CHIP_BASE,
  CHIP_OFF,
  FOCUS,
  TRANSITION,
} from "@/features/explorer/explorer-styles";

interface ProjectInspectorProps {
  project: ExplorerProject;
  related: RelatedModel;
  headingRef?: React.Ref<HTMLHeadingElement>;
  onSelectProject: (projectId: string) => void;
  onFilterTechnology: (technology: string) => void;
  /** Navigation only; the shell decides what opening a project means. */
  onOpenProject?: (projectId: string) => void;
  onClose: () => void;
}

const SECTION_TITLE = `font-mono text-[11px] uppercase tracking-wider ${ACCENT.text}`;
const LINK_ROW = `block w-full rounded-lg border border-white/10 p-3 text-left hover:bg-white/5 ${TRANSITION} ${FOCUS}`;

export function ProjectInspector({
  project,
  related,
  headingRef,
  onSelectProject,
  onFilterTechnology,
  onOpenProject,
  onClose,
}: ProjectInspectorProps) {
  return (
    <section
      aria-labelledby="explorer-inspector-title"
      data-explorer-inspector={project.id}
      className="space-y-5 rounded-xl border border-observatory-violet/30 bg-observatory-panel p-4"
    >
      <header>
        <div className="flex items-start justify-between gap-3">
          <h2
            id="explorer-inspector-title"
            ref={headingRef}
            tabIndex={-1}
            className="text-lg font-semibold text-observatory-ink focus:outline-none"
          >
            {project.label}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={`shrink-0 rounded-lg border border-white/10 px-2.5 py-1 font-mono text-[11px] text-observatory-ink hover:bg-white/5 ${FOCUS}`}
          >
            Close
          </button>
        </div>
        <p className="mt-1 flex flex-wrap gap-x-3 font-mono text-[11px] text-observatory-muted">
          <span className={ACCENT.text}>{project.statusLabel}</span>
          <span>{project.typeLabel}</span>
          <span>{project.deployment}</span>
        </p>
      </header>

      {project.entryQuestion ? (
        <p className="text-sm leading-6 text-observatory-ink">
          {project.entryQuestion}
        </p>
      ) : null}
      <p className="text-sm leading-6 text-observatory-muted">
        {project.summary}
      </p>
      {project.thesis ? (
        <p className="text-sm italic leading-6 text-observatory-muted">
          {project.thesis}
        </p>
      ) : null}
      {project.engineeringIdentity ? (
        <p className={`font-mono text-xs ${ACCENT.text}`}>
          {project.engineeringIdentity}
        </p>
      ) : null}

      <div>
        <h3 className={SECTION_TITLE}>Technologies</h3>
        {project.technologies.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {project.technologies.map((technology) => (
              <li key={technology}>
                <button
                  type="button"
                  onClick={() => onFilterTechnology(technology)}
                  aria-label={`Filter by ${technology}`}
                  className={`${CHIP_BASE} ${CHIP_OFF}`}
                >
                  {technology}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-observatory-muted">
            No technologies are recorded for this project yet.
          </p>
        )}
      </div>

      {related.evolution ? (
        <div>
          <h3 className={SECTION_TITLE}>Evolution</h3>
          <ol className="mt-2 space-y-2">
            {related.evolution.map((node) => (
              <li key={node.id}>
                {node.isCurrent ? (
                  <div
                    aria-current="step"
                    className={`rounded-lg border p-3 ${ACCENT.border}`}
                  >
                    <EvolutionText node={node} current />
                  </div>
                ) : (
                  <button
                    type="button"
                    data-explorer-evolution={node.id}
                    onClick={() => onSelectProject(node.id)}
                    className={LINK_ROW}
                  >
                    <EvolutionText node={node} />
                  </button>
                )}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <div>
        <h3 className={SECTION_TITLE}>Related by technology</h3>
        {related.sharedTechnology.length > 0 ? (
          <>
            <p className="mt-1 text-xs text-observatory-muted">
              Projects listing several of the same technologies. This is an
              overlap in the registry, not a claim about similar design.
            </p>
            <ul className="mt-2 space-y-2">
              {related.sharedTechnology.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    data-explorer-related={item.id}
                    onClick={() => onSelectProject(item.id)}
                    className={LINK_ROW}
                  >
                    <span className="flex flex-wrap items-center gap-x-3 font-mono text-[11px] text-observatory-muted">
                      <span className="text-observatory-ink">{item.label}</span>
                      <span>{item.statusLabel}</span>
                    </span>
                    <span className="mt-1 block text-xs text-observatory-muted">
                      Shares {item.sharedTechnologies.join(", ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-xs text-observatory-muted">
            {project.technologies.length === 0
              ? "No technologies are recorded here, so overlap can’t be assessed."
              : "No other project shares enough recorded technologies to suggest a connection."}
          </p>
        )}
      </div>

      {onOpenProject ? (
        <button
          type="button"
          onClick={() => onOpenProject(project.id)}
          className={`w-full rounded-lg border px-3 py-2 font-mono text-xs text-observatory-ink hover:bg-white/5 ${ACCENT.border} ${FOCUS}`}
        >
          Open full project
        </button>
      ) : null}
    </section>
  );
}

function EvolutionText({
  node,
  current = false,
}: {
  node: EvolutionNode;
  current?: boolean;
}) {
  return (
    <>
      <span className="flex flex-wrap items-center gap-x-3 font-mono text-[11px] text-observatory-muted">
        <span className="text-observatory-ink">
          {node.versionLabel ?? node.name}
        </span>
        <span>{node.statusLabel}</span>
        {current ? <span className={ACCENT.text}>Viewing</span> : null}
      </span>
      <span className="mt-1 block text-xs leading-5 text-observatory-muted">
        {node.summary}
      </span>
    </>
  );
}
