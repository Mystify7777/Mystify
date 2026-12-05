"use client";

import React, { useState } from "react";
import { getProjects } from "@/data/registry/store";
import { getCategoryIntegrityExamples } from "@/features/recruiter/recruiter-content";

const EXPLANATION_ID = "cross-project-explanation";

/** "Why this emerged": the cross-project explanation, rendered independently of the evidence card. */
export function RecruiterCrossProjectSignal() {
  const [showExplanation, setShowExplanation] = useState(false);
  const examples = getCategoryIntegrityExamples(getProjects());

  return (
    <section className="rounded-3xl border border-white/10 bg-observatory-panel p-6 shadow-2xl sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-observatory-muted">
            Cross-project signal
          </p>
          <h2 className="mt-2 text-xl font-medium">Why this emerged</h2>
        </div>
        <button
          type="button"
          aria-expanded={showExplanation}
          aria-controls={EXPLANATION_ID}
          onClick={() => setShowExplanation((current) => !current)}
          className="rounded-xl border border-white/10 px-4 py-2 font-mono text-xs text-observatory-muted transition duration-observatory hover:bg-white/5 hover:text-observatory-ink"
        >
          See why this emerged →
        </button>
      </div>

      {/* Always rendered so aria-controls resolves in both states. */}
      <div id={EXPLANATION_ID} hidden={!showExplanation}>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {examples.length > 0 ? (
            examples.map((example) => (
              <article
                key={example.projectId}
                className="rounded-2xl border border-white/10 p-4"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-observatory-muted">
                  {example.projectName}
                </p>
                <p className="mt-3 text-sm leading-6 text-observatory-ink">
                  {example.thesis}
                </p>
                <p className="mt-3 text-xs text-observatory-muted">
                  {example.engineeringIdentity}
                </p>
              </article>
            ))
          ) : (
            <p className="rounded-2xl border border-white/10 p-4 text-xs leading-5 text-observatory-muted md:col-span-3">
              No cross-project evidence is currently registered.
            </p>
          )}
        </div>
        <p className="mt-5 text-xs leading-5 text-observatory-muted">
          The pattern is derived from the project theses and engineering
          identities represented in the canonical registry. Deeper evidence
          belongs to Engineer Mode.
        </p>
      </div>
    </section>
  );
}
