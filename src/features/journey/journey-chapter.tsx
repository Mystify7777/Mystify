"use client";

import React from "react";
import { provenanceLabel } from "@/features/profile/provenance-label";
import { investigationsFor } from "@/features/engineer/engine-room/investigation/registry";
import type {
  JourneyChapter,
  Statement,
} from "@/features/journey/journey-model";
import { useObservatoryStore } from "@/state/use-observatory-store";

const EYEBROW = "story-accent font-mono text-[11px] uppercase tracking-[0.2em]";
const ACTION =
  "min-h-9 rounded-lg border border-white/15 px-3 py-1.5 font-mono text-xs text-observatory-ink hover:bg-white/5 focus-visible:outline focus-visible:outline-2 [@media(pointer:coarse)]:min-h-11";
const ACTION_STYLE = {
  outlineColor: "hsl(var(--story-hue, 262) 80% 76%)",
};

const profileSources: Record<string, string> = {
  "Master Context v2 §5.1": "Profile · Engineering principles",
  "Master Context v2 §5.2": "Profile · Project scope",
  "Master Context v2 §5.3": "Profile · Project lessons",
  "Master Context v2 §5.4": "Profile · Emerging patterns",
};

/** What a statement rests on, shown with the statement and nowhere else. */
function Source({ statement }: { statement: Statement }) {
  const source = statement.source;
  if (!source) return null;
  return (
    <span
      data-source=""
      className="mt-1 block font-mono text-[10px] text-observatory-muted/80"
    >
      {source.kind === "AUTHORED" && profileSources[source.ref]
        ? "Authored · " + profileSources[source.ref]
        : provenanceLabel(source)}
    </span>
  );
}

/** Opens a registered shell command. A command that is not there is not offered. */
function useRun() {
  const commands = useObservatoryStore((state) => state.commands);
  return (commandId: string) => {
    const command = commands.find((item) => item.id === commandId);
    return command ? () => command.execute() : undefined;
  };
}

/** One chapter's words. Layout only: the text all comes from the model. */
export function JourneyChapterView({
  chapter,
  evidence = false,
}: {
  chapter: JourneyChapter;
  /** Offer the investigations of this chapter's projects. */
  evidence?: boolean;
}) {
  const run = useRun();
  const investigations = evidence
    ? chapter.projects.flatMap((project) => {
        const inspect = run(`projects.inspect.${project.id}`);
        return inspect
          ? investigationsFor(project.id).map((item) => ({
              key: `${project.id}/${item.id}`,
              label: `${project.name}: ${item.title}`,
              inspect,
            }))
          : [];
      })
    : [];
  const destinations = chapter.destinations.filter((item) =>
    run(item.commandId),
  );
  const projects = chapter.projects.filter((item) =>
    run(`projects.open.${item.id}`),
  );

  return (
    <article data-kind={chapter.kind} className="space-y-4">
      <p className={EYEBROW}>{chapter.eyebrow}</p>
      <div>
        <h3 className="text-3xl font-medium leading-tight tracking-tight text-observatory-ink sm:text-4xl">
          {chapter.title.text}
        </h3>
        <Source statement={chapter.title} />
      </div>

      {chapter.framing.map((line) => (
        <p
          key={line}
          data-framing=""
          className="text-base leading-7 text-observatory-muted"
        >
          {line}
        </p>
      ))}

      {chapter.body ? (
        <div>
          <p
            className={
              chapter.kind === "scope"
                ? "story-accent font-mono text-sm"
                : "text-base leading-7 text-observatory-muted"
            }
          >
            {chapter.body.text}
          </p>
          <Source statement={chapter.body} />
        </div>
      ) : null}

      {chapter.lessons.map((lesson) => (
        <div key={lesson.text} className="story-accent-border border-l pl-4">
          <p className="text-lg leading-7 text-observatory-ink">
            {lesson.text}
          </p>
          <Source statement={lesson} />
        </div>
      ))}

      {chapter.versions.length > 0 ? (
        <ol className="space-y-3 pt-2" aria-label="Versions">
          {chapter.versions.map((version) => (
            <li key={version.id} data-project-id={version.id}>
              <span className="text-sm text-observatory-ink">
                {version.name}
              </span>{" "}
              <span className="font-mono text-[11px] text-observatory-muted">
                {version.status}
              </span>
              <span className="block text-sm leading-6 text-observatory-muted">
                {version.text}
              </span>
              <Source statement={version} />
            </li>
          ))}
        </ol>
      ) : null}

      {chapter.lists.map((list) => (
        <div key={list.heading}>
          <p className={EYEBROW}>{list.heading}</p>
          <ul className="mt-1 space-y-1">
            {list.items.map((item) => (
              <li key={item.text} className="text-base text-observatory-ink">
                {item.text}
                <Source statement={item} />
              </li>
            ))}
          </ul>
        </div>
      ))}

      {chapter.caveat ? (
        <p className="font-mono text-[11px] text-observatory-muted">
          {chapter.caveat}
        </p>
      ) : null}

      {projects.length > 0 ? (
        <div className="flex flex-wrap gap-2 pt-1" data-actions="projects">
          {projects.map((project) => (
            <button
              key={project.id}
              type="button"
              className={ACTION}
              style={ACTION_STYLE}
              onClick={run(`projects.open.${project.id}`)}
            >
              Explore {project.name}
            </button>
          ))}
        </div>
      ) : null}

      {investigations.length > 0 ? (
        <div className="space-y-1 pt-1" data-actions="evidence">
          <p className={EYEBROW}>The evidence</p>
          <div className="flex flex-wrap gap-2">
            {investigations.map((item) => (
              <button
                key={item.key}
                type="button"
                className={ACTION}
                style={ACTION_STYLE}
                onClick={item.inspect}
              >
                Inspect: {item.label}
              </button>
            ))}
          </div>
          <p className="font-mono text-[11px] text-observatory-muted">
            Opens the Engine Room, which is part of Engineer mode.
          </p>
        </div>
      ) : null}

      {destinations.length > 0 ? (
        <div
          role="group"
          aria-label="Where to go next"
          className="flex flex-wrap gap-2 pt-2"
          data-actions="destinations"
        >
          {destinations.map((destination) => (
            <button
              key={destination.commandId}
              type="button"
              className={ACTION}
              style={ACTION_STYLE}
              onClick={run(destination.commandId)}
            >
              {destination.label}
            </button>
          ))}
        </div>
      ) : null}
    </article>
  );
}
