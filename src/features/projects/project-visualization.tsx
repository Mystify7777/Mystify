import React, { useId } from "react";
import { MODE_ACCENT } from "@/features/projects/accent";
import {
  arrangeVisualization,
  type ProjectVisualization,
  type VisualizationPlate,
  type RenderedVisualizationNode,
} from "@/features/projects/visualization";
import type { ObservatoryMode } from "@/state/use-observatory-store";

interface ProjectVisualizationViewProps {
  visualization: ProjectVisualization;
  mode: ObservatoryMode;
  /** Opens a neighbouring version's record. Without it, versions are text. */
  onSelectProject?: (projectId: string) => void;
}

const LABEL =
  "font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted";
const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

type Accent = (typeof MODE_ACCENT)[ObservatoryMode];

interface RailStopProps {
  /** The version, e.g. "v1". */
  title: string;
  /** What it is to this record. */
  caption: string;
  identifier: string | null;
  current?: boolean;
  accent: Accent;
  onOpen?: () => void;
  /** Accessible name for the link, when it is one. */
  openLabel?: string;
}

function RailStop({
  title,
  caption,
  identifier,
  current,
  accent,
  onOpen,
  openLabel,
}: RailStopProps) {
  const interactive = Boolean(onOpen);
  const body = (
    <span className="flex items-start gap-3 text-left [@container(min-width:32rem)]:block [@container(min-width:32rem)]:text-center">
      <span
        aria-hidden="true"
        className={`mt-1 block h-3 w-3 shrink-0 rounded-full border-2 [@container(min-width:32rem)]:mx-auto [@container(min-width:32rem)]:mt-0 ${accent.text} ${
          current
            ? "bg-current ring-4 ring-current/20"
            : "bg-observatory-surface"
        }`}
      />
      <span className="min-w-0 [@container(min-width:32rem)]:mt-2 [@container(min-width:32rem)]:block">
        <span
          className={`block text-sm text-observatory-ink ${current ? "font-medium" : ""} ${interactive ? "underline-offset-4 group-hover:underline" : ""}`}
        >
          {title}
        </span>
        <span className="block text-xs text-observatory-muted">{caption}</span>
        {identifier ? (
          <span className="mt-0.5 block break-all font-mono text-[11px] text-observatory-muted">
            {identifier}
          </span>
        ) : null}
      </span>
    </span>
  );

  return (
    <li
      className="min-w-0 [@container(min-width:32rem)]:shrink-0"
      aria-current={current ? "true" : undefined}
    >
      {onOpen ? (
        <button
          type="button"
          aria-label={openLabel}
          onClick={onOpen}
          className={`group block w-full rounded-md px-2 py-1 text-left hover:bg-white/5 [@container(min-width:32rem)]:w-auto [@media(pointer:coarse)]:min-h-11 ${FOCUS} ${accent.text}`}
        >
          {body}
        </button>
      ) : (
        <span className={`block px-2 py-1 ${accent.text}`}>{body}</span>
      )}
    </li>
  );
}

/** A line between two stops. The one thing in this figure that is a connection. */
function RailLine() {
  return (
    <li
      aria-hidden="true"
      className="my-0.5 ml-[1.0625rem] h-5 w-px bg-white/25 [@container(min-width:32rem)]:mx-0 [@container(min-width:32rem)]:mb-0 [@container(min-width:32rem)]:ml-0 [@container(min-width:32rem)]:mt-[1.0625rem] [@container(min-width:32rem)]:h-px [@container(min-width:32rem)]:w-auto [@container(min-width:32rem)]:min-w-6 [@container(min-width:32rem)]:flex-1"
    />
  );
}

/**
 * Earlier version, this record, later version. It is the only relationship
 * the registry records between things, so it is the only thing drawn as
 * connected.
 */
function Lineage({
  plate,
  accent,
  onSelectProject,
}: {
  plate: VisualizationPlate;
  accent: Accent;
  onSelectProject?: (projectId: string) => void;
}) {
  const { earlier, later } = plate;
  if (!earlier && !later) return null;

  const stop = (node: RenderedVisualizationNode, which: string) => (
    <RailStop
      title={node.label}
      caption={node.tag}
      identifier={node.identifier}
      accent={accent}
      onOpen={
        onSelectProject && node.projectId
          ? () => onSelectProject(node.projectId!)
          : undefined
      }
      openLabel={`Open ${node.label}, the ${which} version`}
    />
  );

  return (
    // The rail lays out by the room it has, not by the screen: a window dragged
    // narrow on a wide display is as tight as a phone.
    <div className="[container-type:inline-size]">
      <p className={LABEL}>Version history</p>
      <ol
        aria-label="Version lineage"
        className="mt-3 flex flex-col [@container(min-width:32rem)]:max-w-xl [@container(min-width:32rem)]:flex-row [@container(min-width:32rem)]:items-start [@container(min-width:32rem)]:gap-1"
      >
        {earlier ? (
          <>
            {stop(earlier, "earlier")}
            <RailLine />
          </>
        ) : null}
        <RailStop
          current
          title={plate.version ?? plate.title}
          caption="This record"
          identifier={plate.lens === "structure" ? plate.title : null}
          accent={accent}
        />
        {later ? (
          <>
            <RailLine />
            {stop(later, "later")}
          </>
        ) : null}
      </ol>
    </div>
  );
}

function Fact({ node }: { node: RenderedVisualizationNode }) {
  return (
    <dl className="min-w-0 rounded-lg border border-white/10 bg-white/[0.03] p-3">
      <dt className={LABEL}>{node.tag}</dt>
      <dd className="mt-1.5 text-base text-observatory-ink">{node.label}</dd>
      {node.detail ? (
        <dd className="mt-0.5 break-words font-mono text-xs text-observatory-muted">
          {node.detail}
        </dd>
      ) : null}
      {node.identifier ? (
        <dd className="mt-1 font-mono text-[11px] text-observatory-muted">
          {node.identifier}
        </dd>
      ) : null}
    </dl>
  );
}

function Technologies({
  technologies,
  hiddenCount,
  label,
  showIdentifiers,
}: {
  technologies: readonly RenderedVisualizationNode[];
  hiddenCount: number;
  label: string;
  showIdentifiers: boolean;
}) {
  if (technologies.length === 0) return null;
  return (
    <div>
      <p className={LABEL}>{label}</p>
      <ul
        aria-label="Technologies"
        className={
          showIdentifiers
            ? "mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-2"
            : "mt-2 flex flex-wrap gap-2"
        }
      >
        {technologies.map((node) => (
          <li
            key={node.id}
            className={`min-w-0 border border-white/10 bg-white/[0.03] px-3 py-1 text-sm text-observatory-ink ${
              showIdentifiers ? "rounded-xl" : "rounded-full"
            }`}
          >
            <span className={node.identifier ? "mr-2" : undefined}>
              {node.label}
            </span>
            {node.identifier ? (
              // Its own line when it does not fit beside the name, so a long
              // identifier wraps inside the chip instead of widening the grid.
              <span className="inline-block break-all font-mono text-[11px] text-observatory-muted">
                {node.identifier}
              </span>
            ) : null}
          </li>
        ))}
        {hiddenCount > 0 ? (
          <li className="rounded-full border border-dashed border-white/15 px-3 py-1 text-sm text-observatory-muted">
            +{hiddenCount} more
          </li>
        ) : null}
      </ul>
    </div>
  );
}

/**
 * What the registry records about the project, arranged by kind of fact.
 * It does not draw the facts as a diagram: they are attributes, not parts of
 * a system, and nothing connects them. Only version neighbours are linked.
 */
export function ProjectVisualizationView({
  visualization,
  mode,
  onSelectProject,
}: ProjectVisualizationViewProps) {
  const accent = MODE_ACCENT[mode];
  const captionId = useId();
  const plate = arrangeVisualization(visualization);
  const technologyLabel = plate.technologies[0]?.tag ?? "Stack";

  return (
    <figure
      data-lens={plate.lens}
      data-empty={plate.empty || undefined}
      aria-labelledby={captionId}
      className="rounded-observatory border border-white/10 bg-white/[0.02] p-4 sm:p-5"
    >
      <figcaption id={captionId} className={LABEL}>
        {plate.caption}
      </figcaption>

      {plate.empty ? (
        <p className="mt-3 text-sm text-observatory-muted">
          No deployment, repository, technology or version is recorded for{" "}
          {plate.title}.
        </p>
      ) : (
        <div className="mt-4 space-y-5">
          <Lineage
            plate={plate}
            accent={accent}
            onSelectProject={onSelectProject}
          />
          {plate.deployment || plate.repository ? (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3">
              {plate.deployment ? <Fact node={plate.deployment} /> : null}
              {plate.repository ? <Fact node={plate.repository} /> : null}
            </div>
          ) : null}
          <Technologies
            technologies={plate.technologies}
            hiddenCount={plate.hiddenCount}
            label={technologyLabel}
            showIdentifiers={plate.lens === "structure"}
          />
        </div>
      )}
    </figure>
  );
}
