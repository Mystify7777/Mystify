"use client";

import React, { useMemo } from "react";
import { ScrollStory } from "@/components/story";
import { JourneyChapterView } from "@/features/journey/journey-chapter";
import { buildJourney } from "@/features/journey/journey-model";

/**
 * The Journey as a scroll story. It tells how the scope of the work widened,
 * from the Profile's own sourced content, and adds nothing to it.
 */
export function JourneyApp() {
  const chapters = useMemo(
    () =>
      buildJourney().map((chapter) => ({
        id: chapter.id,
        navLabel: chapter.eyebrow,
        content: <JourneyChapterView chapter={chapter} />,
      })),
    [],
  );

  return <ScrollStory label="Journey story" chapters={chapters} />;
}
