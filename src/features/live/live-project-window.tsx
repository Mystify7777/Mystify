"use client";

import React, { useState } from "react";
import type { LiveProject } from "@/features/live/live-projects";

const LINK =
  "flex h-full items-center px-2 text-observatory-muted hover:text-observatory-ink focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 [@media(pointer:coarse)]:min-w-11 [@media(pointer:coarse)]:justify-center";

/** The title-bar control: the same project in a browser tab. */
export function OpenInNewTab({ project }: { project: LiveProject }) {
  return (
    <a
      className={LINK}
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${project.title} in a new tab`}
      title="Open in new tab"
    >
      <span aria-hidden="true">↗</span>
    </a>
  );
}

/**
 * A hosted project inside a shell window. The site is the project's own
 * page, loaded as it is: a site that does not allow embedding, or needs a
 * sign-in the frame cannot keep, will not work here, and the browser gives no
 * way to detect that, so the hint stays until the frame has loaded.
 */
export function LiveProjectFrame({ project }: { project: LiveProject }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="flex min-h-[60vh] flex-1 flex-col">
      <p className="shrink-0 border-b border-white/10 px-3 py-1.5 font-mono text-[11px] text-observatory-muted">
        {project.verified ? "Verified live" : "URL recorded, not verified"}
        {loaded
          ? null
          : " · Loading. If this stays blank, the site may not allow embedding: use ↗ in the title bar to open it in a new tab."}
      </p>
      <iframe
        title={project.title}
        src={project.url}
        className="min-h-0 w-full flex-1 bg-white"
        // Scripts and forms run as on the site itself, but the page cannot
        // navigate this shell or use top-level browser features.
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}
