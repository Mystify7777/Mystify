"use client";

import { useState } from "react";
import {
  LIMITS,
  OUTCOMES,
  REVISION,
  STAGES,
  STORY_URL,
  VERIFICATION,
  PROJECT_ID,
} from "./halo-queue-content";

const VIEWS = ["Lifecycle", "Failure paths", "Evidence and limits"] as const;
const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-cyan";
const choice = (active: boolean) =>
  `rounded-md border px-3 py-2 text-left text-sm ${focus} ${
    active
      ? "border-observatory-cyan bg-observatory-cyan/10 text-observatory-ink"
      : "border-white/10 text-observatory-muted hover:text-observatory-ink"
  }`;

export function HaloQueueInvestigation({
  onOpenProject,
}: {
  /** Navigation only; the shell decides what opening a project means. */
  onOpenProject?: (projectId: string) => void;
}) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("Lifecycle");
  const [step, setStep] = useState(0);
  const [outcomeId, setOutcomeId] = useState(OUTCOMES[0].id);
  const stage = STAGES[step];
  const outcome = OUTCOMES.find((item) => item.id === outcomeId) ?? OUTCOMES[0];

  return (
    <article className="mx-auto max-w-3xl space-y-6 p-4 text-observatory-ink sm:p-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold">The queue is a promise</h2>
        <p className="text-observatory-muted">
          HaloTask Pro accepts changes offline. What must stay true until the
          server has them?
        </p>
      </header>

      <nav aria-label="Investigation views" className="flex flex-wrap gap-2">
        {VIEWS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={view === name}
            onClick={() => setView(name)}
            className={choice(view === name)}
          >
            {name}
          </button>
        ))}
      </nav>

      {view === "Lifecycle" && (
        <section aria-label="Lifecycle" className="space-y-4">
          <ol className="grid gap-2 sm:grid-cols-5">
            {STAGES.map((item, index) => (
              <li key={item.id} className="grid">
                <button
                  type="button"
                  aria-current={index === step ? "step" : undefined}
                  onClick={() => setStep(index)}
                  className={choice(index === step)}
                >
                  {index + 1}. {item.name}
                </button>
              </li>
            ))}
          </ol>
          <div
            aria-live="polite"
            className="space-y-3 rounded-observatory bg-observatory-panel p-4"
          >
            <p className="text-xs text-observatory-cyan">Verified in source</p>
            <h3 className="text-lg font-medium">{stage.claim}</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-observatory-muted">
              {stage.detail.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <ul aria-label="Evidence" className="space-y-1 font-mono text-xs">
              {stage.evidence.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`break-all text-observatory-cyan underline ${focus}`}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex justify-between">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
              className={`${choice(false)} disabled:opacity-40`}
            >
              Previous stage
            </button>
            <button
              type="button"
              onClick={() =>
                step === STAGES.length - 1
                  ? setView("Failure paths")
                  : setStep(step + 1)
              }
              className={choice(false)}
            >
              {step === STAGES.length - 1 ? "See failure paths" : "Next stage"}
            </button>
          </div>
        </section>
      )}

      {view === "Failure paths" && (
        <section aria-label="Failure paths" className="space-y-4">
          <p className="text-sm text-observatory-muted">
            Pick what happens to one queued change.
          </p>
          <div className="flex flex-wrap gap-2">
            {OUTCOMES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === outcome.id}
                onClick={() => setOutcomeId(item.id)}
                className={choice(item.id === outcome.id)}
              >
                {item.name}
              </button>
            ))}
          </div>
          <div
            aria-live="polite"
            className="space-y-3 rounded-observatory border border-dashed border-observatory-cyan/40 p-4"
          >
            <p className="text-xs text-observatory-muted">
              Explanatory model of the source rules. Nothing is being sent.
            </p>
            <dl className="grid gap-2 sm:grid-cols-3">
              {[
                ["Queue entry", outcome.entry],
                ["Server", outcome.server],
                ["Rest of the run", outcome.rest],
              ].map(([term, value]) => (
                <div
                  key={term}
                  className="rounded-md bg-observatory-elevated p-3"
                >
                  <dt className="text-xs text-observatory-muted">{term}</dt>
                  <dd className="mt-1 font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm">{outcome.note}</p>
          </div>
        </section>
      )}

      {view === "Evidence and limits" && (
        <section aria-label="Evidence and limits" className="space-y-4 text-sm">
          <h3 className="text-lg font-medium">
            What was run on 10 December 2026
          </h3>
          <ul className="list-disc space-y-1 pl-5">
            {VERIFICATION.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h3 className="text-lg font-medium">What is not guaranteed</h3>
          <ul className="list-disc space-y-1 pl-5">
            {LIMITS.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="text-observatory-muted">
            Source revision <code>{REVISION.slice(0, 7)}</code>. The{" "}
            <a
              href={STORY_URL}
              target="_blank"
              rel="noreferrer"
              className={`text-observatory-cyan underline ${focus}`}
            >
              original story
            </a>{" "}
            reviewed an older revision, before server-side retry deduplication,
            batching and conflict handling.
          </p>
        </section>
      )}

      {onOpenProject ? (
        <div className="flex justify-center">
          <button
            type="button"
            className={choice(false)}
            onClick={() => onOpenProject(PROJECT_ID)}
          >
            Open the HaloTask Pro project
          </button>
        </div>
      ) : null}
    </article>
  );
}
