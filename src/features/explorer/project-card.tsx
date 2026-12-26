import React from "react";
import { motion } from "framer-motion";
import { TEMPO } from "@/components/motion/motion-presets";
import { useMotionAllowed } from "@/components/motion/use-motion-allowed";
import type { ExplorerProject } from "@/features/explorer/explorer-model";
import { ACCENT, FOCUS, TRANSITION } from "@/features/explorer/explorer-styles";

const CARD_TECH_LIMIT = 4;

export function ProjectCard({
  project,
  selected,
  onSelect,
  idScope = "all",
  order = "",
}: {
  /** Changes when the result set does: the only time cards glide. */
  order?: string;
  /** Keeps DOM ids unique when a project is listed under several groups. */
  idScope?: string;
  project: ExplorerProject;
  selected: boolean;
  onSelect: (projectId: string) => void;
}) {
  const nameId = `explorer-card-${idScope}-${project.id}-name`.replace(
    /\s+/g,
    "-",
  );
  const shown = project.technologies.slice(0, CARD_TECH_LIMIT);
  const extra = project.technologies.length - shown.length;

  const allowed = useMotionAllowed();

  return (
    <motion.li
      // Position only, and only when the results change, so dragging or
      // resizing the window never makes cards wobble.
      layout={allowed ? "position" : false}
      layoutDependency={order}
      initial={allowed ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={TEMPO.explorer}
    >
      <button
        type="button"
        data-explorer-card={project.id}
        aria-pressed={selected}
        aria-labelledby={nameId}
        aria-describedby={`${nameId}-meta`}
        onClick={() => onSelect(project.id)}
        className={`block h-full w-full rounded-xl border p-4 text-left hover:bg-white/5 ${TRANSITION} ${FOCUS} ${
          selected
            ? "border-observatory-violet/60 bg-observatory-violet/10"
            : "border-white/10"
        }`}
      >
        <span
          id={`${nameId}-meta`}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-observatory-muted"
        >
          <span id={nameId} className="text-observatory-ink">
            {project.label}
          </span>
          <span className={ACCENT.text}>{project.statusLabel}</span>
          <span>{project.typeLabel}</span>
        </span>

        <span className="mt-2 block text-sm leading-6 text-observatory-ink">
          {project.summary}
        </span>

        {project.evolution ? (
          <span className="mt-3 flex flex-wrap items-center gap-1 font-mono text-[10px] text-observatory-muted">
            <span className="sr-only">Version history: </span>
            {project.evolution.map((node, index) => (
              <React.Fragment key={node.id}>
                {index > 0 ? <span aria-hidden="true">→</span> : null}
                <span
                  className={
                    node.isCurrent
                      ? `rounded border px-1 ${ACCENT.border} ${ACCENT.text}`
                      : "px-1"
                  }
                >
                  {node.versionLabel ?? node.name}
                </span>
              </React.Fragment>
            ))}
          </span>
        ) : null}

        <span className="mt-3 flex flex-wrap gap-1.5">
          {shown.length > 0 ? (
            <>
              {shown.map((technology) => (
                <span
                  key={technology}
                  className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[10px] text-observatory-muted"
                >
                  {technology}
                </span>
              ))}
              {extra > 0 ? (
                <span className="px-1 py-0.5 font-mono text-[10px] text-observatory-muted">
                  +{extra} more
                </span>
              ) : null}
            </>
          ) : (
            <span className="font-mono text-[10px] text-observatory-muted">
              No technologies recorded
            </span>
          )}
        </span>
      </button>
    </motion.li>
  );
}
