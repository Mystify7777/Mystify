"use client";

import React, { useMemo } from "react";
import { ScrollStory, type StoryTone } from "@/components/story";
import { JourneyChapterView } from "@/features/journey/journey-chapter";
import { buildJourney } from "@/features/journey/journey-model";

/**
 * The Journey's chapters in a scroll story. One story, two hosts: the Journey
 * app (Explorer, violet) and the Profile window's Immersive view (Recruiter,
 * amber). Only the tone and height differ; the chapters, sources and actions
 * are the same.
 */
export function JourneyStory({
  tone = "violet",
  height,
}: {
  tone?: StoryTone;
  height?: string;
}) {
  const chapters = useMemo(
    () =>
      buildJourney().map((chapter) => ({
        id: chapter.id,
        navLabel: chapter.eyebrow,
        content: <JourneyChapterView chapter={chapter} />,
      })),
    [],
  );

  return (
    <ScrollStory
      label="Journey story"
      chapters={chapters}
      tone={tone}
      height={height}
    />
  );
}
