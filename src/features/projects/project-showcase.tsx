"use client";

import React, { useMemo, useSyncExternalStore } from "react";
import { useMotionAllowed } from "@/components/motion/use-motion-allowed";
import { ScrollStory, StageStory, type StageChapter } from "@/components/story";
import { getProjects } from "@/data/registry/store";
import { MODE_ACCENT } from "@/features/projects/accent";
import { MediaFrame } from "@/features/projects/media-frame";
import { ProjectActionBar } from "@/features/projects/project-action-bar";
import { buildProjectActions } from "@/features/projects/project-actions";
import {
  PROJECT_MEDIA,
  type ProjectMedia,
} from "@/features/projects/project-media";
import {
  buildShowcase,
  type FeatureBeat,
  type HistoryBeat,
  type IdentityBeat,
  type MoreBeat,
  type ProofBeat,
  type ShowcaseBeat,
  type ShowcaseMode,
} from "@/features/projects/showcase-model";
import type { RegistryId } from "@/data/registry/types";

interface ProjectShowcaseProps {
  mode: ShowcaseMode;
  /** Opens a project's detail: always the first step, never a launch. */
  onSelectProject: (projectId: string) => void;
  onLaunchLive?: (projectId: string) => void;
  onInspect?: (projectId: string) => void;
  /** Leaves the story for the full index. */
  onBrowseAll: () => void;
  height?: string;
  /** Swap the manifest, for tests. */
  media?: Readonly<Partial<Record<RegistryId, ProjectMedia>>>;
}

const EYEBROW =
  "font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted";
const BUTTON =
  "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition duration-observatory hover:bg-white/5 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current [@media(pointer:coarse)]:min-h-11";

function Identity({
  beat,
  mode,
  ...handlers
}: {
  beat: IdentityBeat;
  mode: ShowcaseMode;
} & Pick<
  ProjectShowcaseProps,
  "onSelectProject" | "onLaunchLive" | "onInspect"
>) {
  const accent = MODE_ACCENT[mode];
  const project = getProjects().find((item) => item.id === beat.projectId);
  const actions = project ? buildProjectActions(project) : null;
  return (
    <div
      data-beat="identity"
      data-project={beat.projectId}
      className="grid items-center gap-6 sm:grid-cols-[1fr_1.15fr]"
    >
      <div className="space-y-3">
        <p className={`${EYEBROW} ${accent.text}`}>
          {beat.statusLabel}
          {beat.identity ? ` · ${beat.identity}` : ""}
        </p>
        <h2 className="text-3xl font-medium tracking-tight text-observatory-ink">
          {beat.name}
        </h2>
        <p className="text-sm leading-6 text-observatory-ink/90">
          {beat.product}
        </p>
        {beat.role ? (
          <p className="text-xs leading-5 text-observatory-muted">
            <span className="mr-1.5 font-mono text-[10px] uppercase tracking-[0.14em]">
              My role
            </span>
            {beat.role}
          </p>
        ) : null}
        {beat.stack ? (
          <p className="font-mono text-[11px] text-observatory-muted">
            {beat.stack}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => handlers.onSelectProject(beat.projectId)}
            className={`${BUTTON} ${accent.border} ${accent.text}`}
          >
            View details <span aria-hidden="true">→</span>
          </button>
        </div>
        {actions ? (
          <ProjectActionBar
            actions={actions}
            mode={mode}
            name={beat.name}
            onLaunchLive={
              handlers.onLaunchLive
                ? () => handlers.onLaunchLive?.(beat.projectId)
                : undefined
            }
            onInspect={
              handlers.onInspect
                ? () => handlers.onInspect?.(beat.projectId)
                : undefined
            }
          />
        ) : null}
      </div>
      <MediaFrame
        media={beat.media}
        label={`${beat.name}: main screen`}
        hint="The screen a visitor sees first."
      />
    </div>
  );
}

function Feature({ beat, mode }: { beat: FeatureBeat; mode: ShowcaseMode }) {
  const accent = MODE_ACCENT[mode];
  return (
    <div
      data-beat="feature"
      data-project={beat.projectId}
      className="grid items-center gap-6 sm:grid-cols-[1.15fr_1fr]"
    >
      <div className="order-2 space-y-3 sm:order-1 sm:col-start-2">
        <p className={`${EYEBROW} ${accent.text}`}>{beat.projectName}</p>
        <h3 className="text-2xl font-medium tracking-tight text-observatory-ink">
          {beat.title}
        </h3>
        <p className="text-sm leading-6 text-observatory-muted">
          {beat.detail}
        </p>
        {beat.qualifier ? (
          <p className="font-mono text-[11px] text-observatory-muted">
            {beat.qualifier}
          </p>
        ) : null}
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {beat.evidence.map((link) => (
            <li key={link.url}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-observatory-muted underline-offset-2 hover:text-observatory-ink hover:underline"
              >
                {link.label} <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="order-1 sm:col-start-1 sm:row-start-1">
        <MediaFrame
          media={beat.media}
          clip={beat.clip}
          label={`${beat.projectName}: ${beat.title}`}
          hint={beat.detail}
        />
      </div>
    </div>
  );
}

function Proof({ beat, mode }: { beat: ProofBeat; mode: ShowcaseMode }) {
  const accent = MODE_ACCENT[mode];
  return (
    <div
      data-beat="proof"
      data-project={beat.projectId}
      className="grid items-center gap-6 sm:grid-cols-[1fr_1.1fr]"
    >
      <div className="space-y-3">
        <p className={`${EYEBROW} ${accent.text}`}>{beat.projectName}</p>
        <h3 className="text-2xl font-medium tracking-tight text-observatory-ink">
          What backs it
        </h3>
        <ul className="space-y-2">
          {beat.points.map((point) => (
            <li key={point.title} className="text-sm leading-6">
              <span className="text-observatory-ink">{point.title}.</span>{" "}
              <span className="text-observatory-muted">{point.detail}</span>
            </li>
          ))}
        </ul>
        {beat.proof ? (
          <a
            href={beat.proof.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs text-observatory-muted underline-offset-2 hover:text-observatory-ink hover:underline"
          >
            {beat.proof.label} <span aria-hidden="true">↗</span>
          </a>
        ) : null}
      </div>
      <MediaFrame
        media={beat.media}
        label={`${beat.projectName}: a screen that shows it`}
        hint={beat.points[0]?.detail}
      />
    </div>
  );
}

function History({ beat, mode }: { beat: HistoryBeat; mode: ShowcaseMode }) {
  const accent = MODE_ACCENT[mode];
  return (
    <div
      data-beat="history"
      data-project={beat.projectId}
      className="space-y-4"
    >
      <p className={`${EYEBROW} ${accent.text}`}>{beat.projectName}</p>
      <h3 className="text-2xl font-medium tracking-tight text-observatory-ink">
        How it developed
      </h3>
      {beat.story ? (
        <p className="max-w-2xl text-sm leading-6 text-observatory-muted">
          {beat.story}
        </p>
      ) : null}
      <ol className="grid gap-3 sm:grid-cols-3">
        {beat.versions.map((version) => (
          <li key={version.id} data-version={version.id} className="space-y-2">
            <MediaFrame
              media={version.media}
              sizes="auto, (min-width: 640px) 33vw, 100vw"
              label={`${version.label}: how it looked`}
              hint="A screenshot from this version, not a later one."
            />
            <p className="text-sm text-observatory-ink">
              <span className={version.isCurrent ? accent.text : undefined}>
                {version.label}
              </span>{" "}
              <span className="font-mono text-[11px] text-observatory-muted">
                {version.statusLabel}
              </span>
            </p>
            <p className="text-xs leading-5 text-observatory-muted">
              {version.summary}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function More({
  beat,
  mode,
  onSelectProject,
  onBrowseAll,
}: {
  beat: MoreBeat;
  mode: ShowcaseMode;
} & Pick<ProjectShowcaseProps, "onSelectProject" | "onBrowseAll">) {
  const accent = MODE_ACCENT[mode];
  return (
    <div data-beat="more" className="space-y-4">
      <p className={`${EYEBROW} ${accent.text}`}>More work</p>
      <h3 className="text-2xl font-medium tracking-tight text-observatory-ink">
        And the rest
      </h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {beat.tiles.map((tile) => (
          <li key={tile.id}>
            <button
              type="button"
              data-tile={tile.id}
              onClick={() => onSelectProject(tile.id)}
              className="flex w-full items-baseline justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-sm text-observatory-ink transition duration-observatory hover:bg-white/10 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current [@media(pointer:coarse)]:min-h-11"
            >
              {tile.label}
              <span className="font-mono text-[10px] text-observatory-muted">
                {tile.statusLabel}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onBrowseAll}
        className={`${BUTTON} ${accent.border} ${accent.text}`}
      >
        Browse all projects <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

const ROOMY = "(min-width: 640px)";

/** The stage needs room; narrow screens keep the scrolling page. */
function useRoomy() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia?.(ROOMY);
      media?.addEventListener?.("change", onChange);
      return () => media?.removeEventListener?.("change", onChange);
    },
    () => window.matchMedia?.(ROOMY).matches === true,
    () => false,
  );
}

/**
 * The Projects Showcase: the featured work as a scroll story. Explorer reads
 * it as the long version in violet, Recruiter as the short one in amber, from
 * the same records, case studies and media. It only ever opens a project's
 * detail; launching stays an explicit action there (or in the identity beat).
 */
export function ProjectShowcase({
  mode,
  onSelectProject,
  onLaunchLive,
  onInspect,
  onBrowseAll,
  height,
  media = PROJECT_MEDIA,
}: ProjectShowcaseProps) {
  const motion = useMotionAllowed();
  const roomy = useRoomy();
  const beats = useMemo(
    () => buildShowcase(getProjects(), mode, media),
    [mode, media],
  );

  const chapters = useMemo<StageChapter[]>(
    () =>
      beats.map((beat: ShowcaseBeat) => ({
        id: beat.id,
        navLabel: beat.navLabel,
        watermark:
          beat.kind === "identity"
            ? beat.name
            : beat.kind === "more"
              ? undefined
              : beat.projectName,
        wide: true,
        content:
          beat.kind === "identity" ? (
            <Identity
              beat={beat}
              mode={mode}
              onSelectProject={onSelectProject}
              onLaunchLive={onLaunchLive}
              onInspect={onInspect}
            />
          ) : beat.kind === "feature" ? (
            <Feature beat={beat} mode={mode} />
          ) : beat.kind === "proof" ? (
            <Proof beat={beat} mode={mode} />
          ) : beat.kind === "history" ? (
            <History beat={beat} mode={mode} />
          ) : (
            <More
              beat={beat}
              mode={mode}
              onSelectProject={onSelectProject}
              onBrowseAll={onBrowseAll}
            />
          ),
      })),
    [beats, mode, onSelectProject, onLaunchLive, onInspect, onBrowseAll],
  );

  const tone = mode === "explorer" ? "violet" : "amber";

  return motion && roomy ? (
    <StageStory
      label="Projects showcase"
      chapters={chapters}
      tone={tone}
      height={height ?? "min(75dvh, 720px)"}
    />
  ) : (
    <ScrollStory
      label="Projects showcase"
      chapters={chapters}
      tone={tone}
      height={height}
    />
  );
}
