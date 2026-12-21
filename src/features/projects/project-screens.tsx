"use client";

import React, { useState } from "react";
import { MediaFrame } from "@/features/projects/media-frame";
import { getProjectMedia } from "@/features/projects/project-media";
import type { ProjectViewModel } from "@/features/projects/view-model";

export function ProjectScreens({ model }: { model: ProjectViewModel }) {
  const { projectId, header, mode } = model;
  const media = getProjectMedia(projectId);
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  if (!media?.hero) return null;

  const images = [
    media.hero,
    ...(media.features ?? []),
    ...(media.screens ?? []),
  ];
  const current = images[active] ?? media.hero;
  const title = [header.name, header.versionLabel].filter(Boolean).join(" ");
  const viewer = (
    <section
      aria-label={`${title} screenshots`}
      className="mx-auto w-full max-w-[clamp(20rem,64dvh,48rem)] space-y-2"
    >
      <MediaFrame
        key={current.src}
        label={title}
        media={current}
        showFullSize
        sizes="auto, min(100vw, clamp(20rem, 64vh, 48rem))"
      />
      {images.length > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-observatory-ink">
          <button
            type="button"
            className="min-h-11 rounded-lg border border-white/20 px-3"
            onClick={() =>
              setActive((active + images.length - 1) % images.length)
            }
          >
            Previous screen
          </button>
          <span aria-live="polite" aria-atomic="true">
            {active + 1} of {images.length}
            <span className="sr-only"> {current.alt}</span>
          </span>
          <button
            type="button"
            className="min-h-11 rounded-lg border border-white/20 px-3"
            onClick={() => setActive((active + 1) % images.length)}
          >
            Next screen
          </button>
        </div>
      )}
    </section>
  );
  if (mode !== "engineer") return viewer;
  return (
    <details onToggle={(event) => setExpanded(event.currentTarget.open)}>
      <summary className="cursor-pointer py-3 text-sm text-observatory-ink">
        Interface screenshots ({images.length})
      </summary>
      {expanded && viewer}
    </details>
  );
}
