"use client";

import { useState } from "react";
import {
  refreshAccepted,
  type ClaimBasis,
  type Investigation,
} from "./investigations";
import { choice, focus } from "./styles";

const VIEWS = [
  "Source walkthrough",
  "Interleaving model",
  "Evidence and limits",
] as const;
type View = (typeof VIEWS)[number];

const Basis = ({ basis }: { basis: ClaimBasis }) => (
  <p
    data-basis={basis}
    className={`text-xs ${basis === "Verified in source" ? "text-observatory-cyan" : "text-observatory-muted"}`}
  >
    {basis}
  </p>
);

const ExternalLink = ({
  href,
  children,
}: {
  href: string;
  children: string;
}) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer"
    className={`break-all text-observatory-cyan underline ${focus}`}
  >
    {children}
  </a>
);

export function InvestigationPanel({
  investigation,
  projectName,
}: {
  investigation: Investigation;
  projectName: string;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("Source walkthrough");
  const [stepIndex, setStepIndex] = useState(0);
  const [scenarioId, setScenarioId] = useState(
    investigation.model.scenarios[0].id,
  );
  const [frameIndex, setFrameIndex] = useState(0);
  const step = investigation.steps[stepIndex];
  const { scenarios } = investigation.model;
  const scenario =
    scenarios.find((item) => item.id === scenarioId) ?? scenarios[0];
  const frames = scenario.frames;
  const frame = frames[frameIndex] ?? frames[0];
  const { source } = investigation;
  const panelId = `investigation-${investigation.id}`;

  return (
    <article
      aria-label={investigation.title}
      className="space-y-4 rounded-observatory border border-white/10 p-4"
    >
      <header className="space-y-1">
        <p className="text-xs text-observatory-muted">
          Investigation · {projectName}
        </p>
        <h4 className="text-lg font-medium">{investigation.title}</h4>
        <p className="text-sm text-observatory-muted">
          {investigation.question}
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className={choice(open)}
        >
          {open ? "Close investigation" : "Open investigation"}
        </button>
      </header>

      {open && (
        <div id={panelId} className="space-y-4">
          <nav
            aria-label="Investigation views"
            className="flex flex-wrap gap-2"
          >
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

          {view === "Source walkthrough" && (
            <section aria-label="Source walkthrough" className="space-y-3">
              <ol className="grid gap-2 sm:grid-cols-3">
                {investigation.steps.map((item, index) => (
                  <li key={item.id} className="grid">
                    <button
                      type="button"
                      aria-current={index === stepIndex ? "step" : undefined}
                      onClick={() => setStepIndex(index)}
                      className={choice(index === stepIndex)}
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
                <Basis basis="Verified in source" />
                <h5 className="text-base font-medium">{step.claim}</h5>
                <ul className="list-disc space-y-1 pl-5 text-sm text-observatory-muted">
                  {step.detail.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <ul
                  aria-label="Evidence"
                  className="space-y-1 font-mono text-xs"
                >
                  {step.evidence.map((link) => (
                    <li key={link.href}>
                      <ExternalLink href={link.href}>{link.label}</ExternalLink>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex justify-between">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => setStepIndex(stepIndex - 1)}
                  className={`${choice(false)} disabled:opacity-40`}
                >
                  Previous step
                </button>
                <button
                  type="button"
                  onClick={() =>
                    stepIndex === investigation.steps.length - 1
                      ? setView("Interleaving model")
                      : setStepIndex(stepIndex + 1)
                  }
                  className={choice(false)}
                >
                  {stepIndex === investigation.steps.length - 1
                    ? "See the interleaving model"
                    : "Next step"}
                </button>
              </div>
            </section>
          )}

          {view === "Interleaving model" && (
            <section aria-label="Interleaving model" className="space-y-3">
              <div className="space-y-1 rounded-observatory border border-dashed border-observatory-cyan/40 p-4">
                <Basis basis="Modeled" />
                <p className="text-sm text-observatory-muted">
                  {investigation.model.caption}
                </p>
              </div>
              <nav aria-label="Scenarios" className="flex flex-wrap gap-2">
                {scenarios.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={item.id === scenario.id}
                    onClick={() => {
                      setScenarioId(item.id);
                      setFrameIndex(0);
                    }}
                    className={choice(item.id === scenario.id)}
                  >
                    {item.name}
                  </button>
                ))}
              </nav>
              <ol className="grid gap-2 sm:grid-cols-4">
                {frames.map((item, index) => (
                  <li key={item.id} className="grid">
                    <button
                      type="button"
                      aria-current={index === frameIndex ? "step" : undefined}
                      onClick={() => setFrameIndex(index)}
                      className={choice(index === frameIndex)}
                    >
                      {index + 1}. {item.id}
                    </button>
                  </li>
                ))}
              </ol>
              <div
                aria-live="polite"
                className="space-y-3 rounded-observatory bg-observatory-panel p-4"
              >
                <h5 className="text-base font-medium">{frame.title}</h5>
                <dl className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-md bg-observatory-elevated p-3">
                    <dt className="text-xs text-observatory-muted">Account</dt>
                    <dd className="mt-1 font-medium">{frame.account}</dd>
                  </div>
                  <div className="rounded-md bg-observatory-elevated p-3">
                    <dt className="text-xs text-observatory-muted">
                      Current generation
                    </dt>
                    <dd className="mt-1 font-medium">{frame.generation}</dd>
                  </div>
                </dl>
                <ul aria-label="Stored sessions" className="space-y-1 text-sm">
                  {frame.sessions.length === 0 && (
                    <li data-sessions="none">No sessions stored.</li>
                  )}
                  {frame.sessions.map((session) => {
                    const accepted = refreshAccepted(
                      frame.account,
                      frame.generation,
                      session,
                    );
                    return (
                      <li
                        key={session.id}
                        data-session={session.id}
                        data-accepted={accepted}
                      >
                        <span className="font-mono">{session.id}</span> issued
                        at generation {session.generation}:{" "}
                        <span
                          className={
                            accepted
                              ? "text-observatory-ink"
                              : "text-observatory-muted"
                          }
                        >
                          {accepted ? "refresh accepted" : "refresh rejected"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-sm">{frame.note}</p>
              </div>
              <div className="space-y-1">
                <Basis basis="Authored explanation" />
                <p className="text-sm text-observatory-muted">
                  {investigation.model.lesson}
                </p>
              </div>
            </section>
          )}

          {view === "Evidence and limits" && (
            <section
              aria-label="Evidence and limits"
              className="space-y-4 text-sm"
            >
              <h5 className="text-base font-medium">What was run</h5>
              {investigation.verification.length === 0 ? (
                <p className="text-observatory-muted">
                  Nothing was run for this investigation.
                </p>
              ) : (
                <ul className="list-disc space-y-1 pl-5">
                  {investigation.verification.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
              <h5 className="text-base font-medium">
                Limits and open questions
              </h5>
              <ul className="list-disc space-y-1 pl-5">
                {investigation.limits.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="text-observatory-muted">
                Source:{" "}
                <ExternalLink
                  href={`${source.repository}/tree/${source.revision}`}
                >{`${source.repository.replace("https://github.com/", "")} at ${source.revision.slice(0, 7)}`}</ExternalLink>
                , {source.revisionNote}. Story reviewed {source.storyReviewed}:{" "}
                <ExternalLink href={source.story.href}>
                  {source.story.label}
                </ExternalLink>
                . The story is the owner&rsquo;s account; the walkthrough above
                was re-read against the source.
              </p>
            </section>
          )}
        </div>
      )}
    </article>
  );
}
