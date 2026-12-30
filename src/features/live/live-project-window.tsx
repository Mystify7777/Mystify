"use client";

import React, { useEffect, useState } from "react";
import type { EmbedVerdict } from "@/features/live/embedding";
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

/** Answers already known this session. "Cannot tell" is never kept. */
const verdicts = new Map<string, EmbedVerdict>();

const CHECK_TIMEOUT_MS = 3_000;

/**
 * Asks the server whether the project's site allows itself to be framed here.
 * "checking" until it answers; if the question cannot be put or is not
 * answered in time, the verdict is "cannot tell" and the frame is tried.
 */
export function useEmbedVerdict(projectId: string): EmbedVerdict | "checking" {
  const [verdict, setVerdict] = useState<EmbedVerdict | "checking">(
    () => verdicts.get(projectId) ?? "checking",
  );

  useEffect(() => {
    const known = verdicts.get(projectId);
    if (known) {
      setVerdict(known);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
    fetch(`/api/embed-check?project=${encodeURIComponent(projectId)}`, {
      signal: controller.signal,
    })
      .then((response) =>
        response.ok ? response.json() : { embeddable: null },
      )
      .then((answer: EmbedVerdict) => {
        if (answer.embeddable !== null) verdicts.set(projectId, answer);
        if (!cancelled) setVerdict(answer);
      })
      .catch(() => {
        // Not answered, or answered badly: try the frame and let the visitor
        // see what happens.
        if (!cancelled) setVerdict({ embeddable: null });
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [projectId]);

  return verdict;
}

/** Shown instead of the browser's own error page for a site that says no. */
function EmbedBlocked({
  project,
  reason,
}: {
  project: LiveProject;
  reason: string;
}) {
  return (
    <div
      role="status"
      data-embed-blocked=""
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 bg-observatory-surface px-6 py-10 text-center"
    >
      <span
        aria-hidden="true"
        className="grid h-12 w-12 place-items-center rounded-xl border border-white/15 font-mono text-lg text-observatory-muted"
      >
        ⊘
      </span>
      <div className="max-w-sm space-y-2">
        <p className="text-base text-observatory-ink">
          {project.title} doesn&rsquo;t allow embedding
        </p>
        <p className="text-sm leading-6 text-observatory-muted">
          This site asks browsers not to show it inside another page, so it
          can&rsquo;t open in this window. Try opening it in its own tab.
        </p>
      </div>
      <a
        href={project.url}
        target="_blank"
        rel="noopener noreferrer"
        className="min-h-10 rounded-lg border border-white/20 px-4 py-2 font-mono text-sm text-observatory-ink hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-cyan [@media(pointer:coarse)]:min-h-11"
      >
        Open in new tab ↗
      </a>
      <p className="font-mono text-[11px] text-observatory-muted">{reason}</p>
    </div>
  );
}

/**
 * A hosted project inside a shell window. The site is the project's own page,
 * loaded as it is. Whether it allows framing is read from its own headers
 * first (see `useEmbedVerdict`), so a site that says no gets a themed panel
 * instead of the browser's error page. Anything the headers cannot show, such
 * as a site that is down or needs a sign-in the frame cannot keep, still ends
 * blank, so the hint stays under the frame.
 */
export function LiveProjectFrame({ project }: { project: LiveProject }) {
  const verdict = useEmbedVerdict(project.projectId);

  if (verdict !== "checking" && verdict.embeddable === false) {
    return <EmbedBlocked project={project} reason={verdict.reason} />;
  }

  return (
    <div className="flex min-h-[60vh] flex-1 flex-col">
      <p className="shrink-0 border-b border-white/10 px-3 py-1.5 font-mono text-[11px] text-observatory-muted">
        {project.verified ? "Verified live" : "URL recorded, not verified"}
        {" · If this stays blank, the site may not allow embedding. "}
        <a
          href={project.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-observatory-ink underline underline-offset-4"
        >
          Open in new tab ↗
        </a>
      </p>
      {verdict === "checking" ? (
        <p
          role="status"
          className="flex min-h-0 flex-1 items-center justify-center bg-observatory-surface font-mono text-xs text-observatory-muted"
        >
          Checking that this site can be shown here…
        </p>
      ) : (
        <iframe
          title={project.title}
          src={project.url}
          className="min-h-0 w-full flex-1 bg-white"
          // Scripts and forms run as on the site itself, but the page cannot
          // navigate this shell or use top-level browser features.
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
    </div>
  );
}
