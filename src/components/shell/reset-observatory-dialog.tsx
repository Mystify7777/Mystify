"use client";

import React from "react";
import { ModalOverlay } from "@/components/shell/modal-overlay";
import { describeVisitorData } from "@/components/shell/visitor-data";

interface ResetObservatoryDialogProps {
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Asks before forgetting. Cancel has initial focus, so a stray Enter or Space
 * (the command was just chosen from the palette) can never confirm the reset.
 */
export function ResetObservatoryDialog({
  onConfirm,
  onCancel,
}: ResetObservatoryDialogProps) {
  return (
    <ModalOverlay title="Reset Observatory?" onClose={onCancel}>
      <div className="space-y-3 text-left text-observatory-muted">
        <p>
          This clears what this site remembers about you in this browser. It
          cannot be undone. Previously submitted feedback and usage statistics
          stay on the server.
        </p>
        <ul
          aria-label="What will be forgotten"
          className="list-disc space-y-1 pl-5 text-observatory-ink"
        >
          {describeVisitorData().map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Your open windows go too, and you will enter the Observatory as if for
          the first time. The portfolio itself, other sites, and the projects it
          links to are not affected.
        </p>
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          data-autofocus
          className="min-h-10 rounded-lg border border-white/15 px-5 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber [@media(pointer:coarse)]:min-h-11"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          className="min-h-10 rounded-lg border border-red-400/60 px-5 text-red-200 hover:bg-red-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300 [@media(pointer:coarse)]:min-h-11"
          onClick={onConfirm}
        >
          Reset Observatory
        </button>
      </div>
    </ModalOverlay>
  );
}
