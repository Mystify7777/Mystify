"use client";

import React from "react";
import { RecruiterContactCard } from "@/features/recruiter/contact-card";
import { RecruiterCrossProjectSignal } from "@/features/recruiter/cross-project-signal";
import { RecruiterEvidenceCard } from "@/features/recruiter/evidence-card";
import { FlagshipSequence } from "@/features/recruiter/flagship-sequence";

interface RecruiterWorkspaceProps {
  /** Recruiter never owns project views: the shell opens the shared Projects App. */
  onViewProject?: (projectId: string) => void;
}

/**
 * Recruiter 90-second journey, in order:
 * identity and essential evidence → flagship projects → why this emerged →
 * start a conversation.
 */
export function RecruiterWorkspace({ onViewProject }: RecruiterWorkspaceProps) {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <RecruiterEvidenceCard />
      <FlagshipSequence onViewProject={onViewProject} />
      <RecruiterCrossProjectSignal />
      <RecruiterContactCard />
    </div>
  );
}
