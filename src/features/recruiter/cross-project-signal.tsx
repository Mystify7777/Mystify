"use client";

import React, { useState } from "react";
import { getProjects } from "@/data/registry/store";
import {
  getCategoryIntegrityExamples,
  RECRUITER_IDENTITY,
} from "@/features/recruiter/recruiter-content";

const EXPLANATION_ID = "cross-project-explanation";

/** "Where it shows up": project examples, collapsed beneath the dashboard. */
export function RecruiterCrossProjectSignal() {
  const [showExplanation, setShowExplanation] = useState(false);
  const examples = getCategoryIntegrityExamples(getProjects());

  return (
    <section className="rounded-observatory border border-white/10 bg-observatory-panel/80 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-observatory-muted">
            Cross-project signal
          </p>
          <h2 className="text-sm font-medium">Where it shows up</h2>
        </div>
        <button
          type="button"
          aria-expanded={showExplanation}
          aria-controls={EXPLANATION_ID}
          onClick={() => setShowExplanation((current) => !current)}
          className="rounded-xl border border-white/10 px-4 py-2 font-mono text-xs text-observatory-muted transition duration-observatory hover:bg-white/5 hover:text-observatory-ink"
        >
          See project examples →
        </button>
      </div>

      <p className="mt-2 text-xs leading-5 text-observatory-muted">
        A principle I am testing across my projects: &ldquo;
        {RECRUITER_IDENTITY.engineeringPrinciple}&rdquo; A candidate pattern,
        not yet backed by recorded observations.
      </p>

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
          These are the stated theses and engineering identities from the
          project records, not observed evidence. Deeper detail belongs to
          Engineer Mode.
        </p>
      </div>
    </section>
  );
}
