"use client";

import { useEffect, useId, useRef, useState } from "react";
import { choice, focus } from "../styles";
import { investigationRecord, jsonForScript } from "./machine";
import { citedModuleIds } from "../module-map/registry";
import type { ModuleMap } from "../module-map/types";
import type { ClaimBasis, Investigation } from "./types";

function OnTheMap({
  maps,
  hrefs,
  onShow,
}: {
  maps: ModuleMap[];
  hrefs: string[];
  onShow: (map: ModuleMap) => void;
}) {
  // The first map that has any of the cited files; a project's overview comes first.
  const map = maps.find((item) => citedModuleIds(item, hrefs).size > 0);
  if (!map) return null;
  const ids = citedModuleIds(map, hrefs);
  const names = map.modules
    .filter((item) => ids.has(item.id))
    .map(
      (item) =>
        item.label ??
        item.file
          .split("/")
          .pop()!
          .replace(/\.[^.]+$/, ""),
    );
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-observatory-muted">
      <span>
        On the module map{map.tab ? ` (${map.tab})` : ""}: {names.join(", ")}.
      </span>
      <button
        type="button"
        onClick={() => onShow(map)}
        className={`${choice(false)} text-xs`}
      >
        Show on map
      </button>
    </p>
  );
}

type View = "walkthrough" | "model" | "evidence";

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

/**
 * One investigation. Every step, scenario, frame, run and limit is in the page
 * at all times; the panel only chooses which one a person is looking at, using
 * the `hidden` attribute. The full record is embedded as JSON for programs.
 */
export function InvestigationPanel({
  investigation,
  projectName,
  defaultOpen = false,
  onCitedChange,
  moduleMaps,
  onShowMap,
}: {
  investigation: Investigation;
  projectName: string;
  defaultOpen?: boolean;
  /** Told which links the shown step cites, and [] when none is shown. */
  onCitedChange?: (hrefs: string[]) => void;
  /** The project's module map, to name the cited files that are on it. */
  moduleMaps?: ModuleMap[];
  /** Brings the map into view; offered only for a step that cites a mapped file. */
  onShowMap?: (map: ModuleMap) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [view, setView] = useState<View>("walkthrough");
  const [stepIndex, setStepIndex] = useState(0);
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [copied, setCopied] = useState<"idle" | "done" | "unavailable">("idle");
  const id = useId();
  const report = useRef(onCitedChange);
  report.current = onCitedChange;
  const shown = open && view === "walkthrough" ? stepIndex : -1;
  useEffect(() => {
    const step = investigation.steps[shown];
    report.current?.(step ? step.evidence.map((link) => link.href) : []);
    return () => report.current?.([]);
  }, [investigation, shown]);
  const { source, steps, model, verification, limits, views } = investigation;
  const evidenceCount = steps.reduce((n, step) => n + step.evidence.length, 0);

  const viewNames: Record<View, string> = {
    walkthrough: views.walkthrough,
    model: views.model,
    evidence: "Evidence and limits",
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(investigationRecord(investigation), null, 2),
      );
      setCopied("done");
    } catch {
      setCopied("unavailable");
    }
  };

  return (
    <article
      aria-label={investigation.title}
      data-investigation={investigation.id}
      data-project={investigation.projectId}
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
        <p className="text-xs text-observatory-muted">
          {steps.length} steps · {model.scenarios.length}{" "}
          {model.scenarios.length === 1 ? "scenario" : "scenarios"} ·{" "}
          {evidenceCount} source links · {limits.length} stated limits
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-body`}
          onClick={() => setOpen(!open)}
          className={choice(open)}
        >
          {open ? "Close investigation" : "Open investigation"}
        </button>
      </header>

      <div id={`${id}-body`} hidden={!open} className="space-y-4">
        <nav aria-label="Investigation views" className="flex flex-wrap gap-2">
          {(Object.keys(viewNames) as View[]).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={view === name}
              onClick={() => setView(name)}
              className={choice(view === name)}
            >
              {viewNames[name]}
            </button>
          ))}
        </nav>

        <section
          aria-label={viewNames.walkthrough}
          hidden={view !== "walkthrough"}
          className="space-y-3"
        >
          <ol className="grid gap-2 sm:grid-cols-3">
            {steps.map((item, index) => (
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
          {steps.map((item, index) => (
            <div
              key={item.id}
              data-step={item.id}
              hidden={index !== stepIndex}
              aria-live="polite"
              className="space-y-3 rounded-observatory bg-observatory-panel p-4"
            >
              <Basis basis={item.basis} />
              <h5 className="text-base font-medium">{item.claim}</h5>
              <ul className="list-disc space-y-1 pl-5 text-sm text-observatory-muted">
                {item.detail.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <ul aria-label="Evidence" className="space-y-1 font-mono text-xs">
                {item.evidence.map((link) => (
                  <li key={link.href}>
                    <ExternalLink href={link.href}>{link.label}</ExternalLink>
                  </li>
                ))}
              </ul>
              {moduleMaps && onShowMap && (
                <OnTheMap
                  maps={moduleMaps}
                  hrefs={item.evidence.map((link) => link.href)}
                  onShow={onShowMap}
                />
              )}
            </div>
          ))}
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
                stepIndex === steps.length - 1
                  ? setView("model")
                  : setStepIndex(stepIndex + 1)
              }
              className={choice(false)}
            >
              {stepIndex === steps.length - 1
                ? `See ${views.model.toLowerCase()}`
                : "Next step"}
            </button>
          </div>
        </section>

        <section
          aria-label={viewNames.model}
          hidden={view !== "model"}
          className="space-y-3"
        >
          <div className="space-y-1 rounded-observatory border border-dashed border-observatory-cyan/40 p-4">
            <Basis basis="Modeled" />
            <p className="text-sm text-observatory-muted">{model.caption}</p>
          </div>
          {model.scenarios.length > 1 && (
            <nav aria-label="Scenarios" className="flex flex-wrap gap-2">
              {model.scenarios.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={index === scenarioIndex}
                  onClick={() => {
                    setScenarioIndex(index);
                    setFrameIndex(0);
                  }}
                  className={choice(index === scenarioIndex)}
                >
                  {item.name}
                </button>
              ))}
            </nav>
          )}
          {model.scenarios.map((item, scenarioAt) => (
            <div
              key={item.id}
              data-scenario={item.id}
              hidden={scenarioAt !== scenarioIndex}
              className="space-y-3"
            >
              {item.frames.length > 1 && (
                <ol className="grid gap-2 sm:grid-cols-4">
                  {item.frames.map((frame, index) => (
                    <li key={frame.id} className="grid">
                      <button
                        type="button"
                        aria-current={index === frameIndex ? "step" : undefined}
                        onClick={() => setFrameIndex(index)}
                        className={choice(index === frameIndex)}
                      >
                        {index + 1}. {frame.id}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
              {item.frames.map((frame, index) => (
                <div
                  key={frame.id}
                  data-frame={frame.id}
                  hidden={index !== frameIndex}
                  aria-live="polite"
                  className="space-y-3 rounded-observatory bg-observatory-panel p-4"
                >
                  <h5 className="text-base font-medium">{frame.title}</h5>
                  <dl className="grid gap-2 sm:grid-cols-3">
                    {frame.facts.map((fact) => (
                      <div
                        key={fact.label}
                        className="rounded-md bg-observatory-elevated p-3"
                      >
                        <dt className="text-xs text-observatory-muted">
                          {fact.label}
                        </dt>
                        <dd className="mt-1 font-medium">{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                  {frame.lists?.map((list) => (
                    <ul
                      key={list.label}
                      aria-label={list.label}
                      className="space-y-1 text-sm"
                    >
                      {list.items.length === 0 && (
                        <li data-list-empty={list.label}>{list.emptyText}</li>
                      )}
                      {list.items.map((entry) => (
                        <li
                          key={entry.id}
                          data-item={entry.id}
                          data-state={entry.state}
                        >
                          {entry.text}
                        </li>
                      ))}
                    </ul>
                  ))}
                  <p className="text-sm">{frame.note}</p>
                </div>
              ))}
            </div>
          ))}
          {model.lesson && (
            <div className="space-y-1">
              <Basis basis="Authored explanation" />
              <p className="text-sm text-observatory-muted">{model.lesson}</p>
            </div>
          )}
        </section>

        <section
          aria-label="Evidence and limits"
          hidden={view !== "evidence"}
          className="space-y-4 text-sm"
        >
          <h5 className="text-base font-medium">
            What was run{verification.ranOn ? ` on ${verification.ranOn}` : ""}
          </h5>
          {verification.lines.length === 0 ? (
            <p className="text-observatory-muted">
              Nothing was run for this investigation.
            </p>
          ) : (
            <ul className="list-disc space-y-1 pl-5">
              {verification.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <h5 className="text-base font-medium">Limits and open questions</h5>
          <ul className="list-disc space-y-1 pl-5">
            {limits.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="text-observatory-muted">
            Source:{" "}
            <ExternalLink
              href={`${source.repository}/tree/${source.revision}`}
            >{`${source.repository.replace("https://github.com/", "")} at ${source.revision.slice(0, 7)}`}</ExternalLink>
            , {source.revisionNote}.{" "}
            {source.storyReviewed
              ? `Story reviewed ${source.storyReviewed}: `
              : "Story: "}
            <ExternalLink href={source.story.href}>
              {source.story.label}
            </ExternalLink>
            . The story is the owner&rsquo;s account; the walkthrough was
            re-read against the source.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={copy} className={choice(false)}>
              Copy this investigation as JSON
            </button>
            <span role="status" className="text-xs text-observatory-muted">
              {copied === "done" && "Copied."}
              {copied === "unavailable" &&
                "Copying is not available here. The same record is in the page as a JSON script."}
            </span>
          </div>
        </section>

        <script
          type="application/json"
          data-investigation-record={investigation.id}
          dangerouslySetInnerHTML={{
            __html: jsonForScript(investigationRecord(investigation)),
          }}
        />
      </div>
    </article>
  );
}
