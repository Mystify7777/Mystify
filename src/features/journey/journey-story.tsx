"use client";

import { useIsDesktop } from "@/components/shell/window-manager";
import React, { useMemo } from "react";
import {
  ScrollStory,
  StageStory,
  useStage,
  type StageChapter,
  type StoryTone,
} from "@/components/story";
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
  staged = false,
}: {
  /** Travel through the chapters on a stage, where motion and room allow. */
  staged?: boolean;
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
  const canStage = useStage();
  const desktop = useIsDesktop();
  const compact =
    (evidence || staged) &&
    !desktop &&
    typeof window !== "undefined" &&
    !!window.matchMedia;
  const story = useMemo<StageChapter[]>(
    () =>
      buildJourney().map((chapter) => ({
        id: chapter.id,
        navLabel: compact ? chapter.title.text : chapter.eyebrow,
        // The level of scope, when the chapter names one.
        watermark: chapter.eyebrow.split(" · ")[1],
        // Lists need the width on a stage, where a chapter has one screen.
        wide: chapter.versions.length > 0 || chapter.lists.length > 0,
        content: (
          <JourneyChapterView
            // A host with its own ending replaces the closing chapter's links.
            chapter={ending ? { ...chapter, destinations: [] } : chapter}
            evidence={evidence}
          />
        ),
      })),
    [evidence, ending, compact],
  );
  const chapters = ending
    ? [...story, { id: "next", navLabel: "Where next", content: ending }]
    : story;

  if (staged && canStage && !compact) {
    return (
      <StageStory
        label="Journey story"
        chapters={chapters}
        tone={tone}
        height={height ?? "min(75dvh, 720px)"}
        variant="depth"
      />
    );
  }

  return (
    <ScrollStory
      namedControls={compact}
      label="Journey story"
      chapters={chapters.map((chapter) => ({ ...chapter, wide: false }))}
      tone={tone}
      height={height}
      request={request}
      onActiveChange={onActiveChange}
    />
  );
}
