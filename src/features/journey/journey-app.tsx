"use client";

import React, { useEffect, useRef, useState } from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import { JourneyStory } from "@/features/journey/journey-story";

/**
 * The Journey as an app: how the scope of the work widened, told as a scroll
 * story from the Profile's own sourced content, and nothing added to it.
 *
 * The chapter the reader is on is kept as the app's `view`, so closing and
 * reopening the window, or leaving Explorer for the Engine Room and coming
 * back, returns to it. A launch that names a chapter goes there.
 */
export function JourneyApp({ intent, navigate }: Partial<AppProps> = {}) {
  const view = intent?.view;
  const [request, setRequest] = useState(() =>
    view ? { id: view } : undefined,
  );
  // Chapters this reader reached and reported, in order. The shell hands each
  // back as the intent, and one of those must not scroll the reader to where
  // they already are, or to where they were a moment ago.
  const reported = useRef<string[]>([]);
  // The intent already acted on, so what the window opened with is not asked for twice.
  const seen = useRef(view);

  useEffect(() => {
    if (view === seen.current) return;
    seen.current = view;
    if (!view) return;
    const echo = reported.current.indexOf(view);
    if (echo >= 0) {
      reported.current.splice(0, echo + 1);
      return;
    }
    setRequest({ id: view });
  }, [view]);

  return (
    <JourneyStory
      evidence
      request={request}
      onActiveChange={(id) => {
        reported.current.push(id);
        navigate?.({ view: id });
      }}
    />
  );
}
