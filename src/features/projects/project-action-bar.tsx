import React from "react";
import { MODE_ACCENT } from "@/features/projects/accent";
import {
  hasProjectActions,
  type ProjectActions,
} from "@/features/projects/project-actions";
import type { ObservatoryMode } from "@/state/use-observatory-store";

interface ProjectActionBarProps {
  actions: ProjectActions;
  mode: ObservatoryMode;
  /** Opens the hosted project. Without it the launch action is not offered. */
  onLaunchLive?: () => void;
  /** Opens the project's investigation. Without it that action is omitted. */
  onInspect?: () => void;
  /** Names the landmark, so two action bars on a page are told apart. */
  name?: string;
}

const BUTTON =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition duration-observatory ease-observatory hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current [@media(pointer:coarse)]:min-h-11";

/**
 * The project's actions, shared by all three modes. Launching is always an
 * explicit action here; nothing on this page loads the hosted site until the
 * visitor chooses to.
 */
export function ProjectActionBar({
  actions,
  mode,
  onLaunchLive,
  onInspect,
  name,
}: ProjectActionBarProps) {
  const accent = MODE_ACCENT[mode];
  const launch = actions.live && onLaunchLive ? actions.live : null;
  const inspect = actions.investigations > 0 && onInspect ? onInspect : null;
  const external = {
    target: "_blank",
    rel: "noopener noreferrer",
  } as const;

  if (
    !hasProjectActions({
      ...actions,
      live: launch,
      investigations: inspect ? actions.investigations : 0,
    })
  ) {
    return null;
  }

  return (
    <section
      aria-label={name ? `${name} actions` : "Project actions"}
      className="space-y-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        {launch ? (
          <button
            type="button"
            onClick={onLaunchLive}
            className={`${BUTTON} ${accent.border} ${accent.text}`}
          >
            Open project
          </button>
        ) : null}
        {actions.live ? (
          <a
            href={actions.live.url}
            {...external}
            className={`${BUTTON} border-white/15 text-observatory-ink`}
          >
            Open in new tab <span aria-hidden="true">↗</span>
          </a>
        ) : null}
        {actions.repository ? (
          <a
            href={actions.repository.url}
            {...external}
            className={`${BUTTON} border-white/15 text-observatory-ink`}
          >
            Repository ({actions.repository.label}){" "}
            <span aria-hidden="true">↗</span>
          </a>
        ) : null}
        {inspect ? (
          <button
            type="button"
            onClick={inspect}
            className={`${BUTTON} border-white/15 text-observatory-ink`}
          >
            {mode === "engineer"
              ? "Open investigation"
              : "Inspect in Engineer mode"}
          </button>
        ) : null}
      </div>

      {actions.recordedUrl || actions.links.length > 0 ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-observatory-muted">
          {actions.recordedUrl ? (
            <li>
              <a
                href={actions.recordedUrl}
                {...external}
                className="underline-offset-2 hover:text-observatory-ink hover:underline"
              >
                Site: URL recorded, not verified{" "}
                <span aria-hidden="true">↗</span>
              </a>
            </li>
          ) : null}
          {actions.links.map((link) => (
            <li key={link.url}>
              <a
                href={link.url}
                {...external}
                className="underline-offset-2 hover:text-observatory-ink hover:underline"
              >
                {link.label} <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
