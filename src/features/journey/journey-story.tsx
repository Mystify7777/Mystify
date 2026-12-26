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
  evidence = false,
  request,
  onActiveChange,
  ending,
}: {
  /** Where to go once the story is over, as a last chapter of its own. */
  ending?: React.ReactNode;
  tone?: StoryTone;
  height?: string;
  /** Offer each chapter's investigations. Explorer's app does; Recruiter's view does not. */
  evidence?: boolean;
  /** A chapter to open on, or to scroll to (see ScrollStory). */
  request?: { id: string };
  onActiveChange?: (chapterId: string) => void;
}) {
  const story = useMemo(
    () =>
      buildJourney().map((chapter) => ({
        id: chapter.id,
        navLabel: chapter.eyebrow,
        content: <JourneyChapterView chapter={chapter} evidence={evidence} />,
      })),
    [evidence],
  );
  const chapters = ending
    ? [...story, { id: "next", navLabel: "Where next", content: ending }]
    : story;

  return (
    <ScrollStory
      label="Journey story"
      chapters={chapters}
      tone={tone}
      height={height}
      request={request}
      onActiveChange={onActiveChange}
    />
  );
}
