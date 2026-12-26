import React, { useId, useState } from "react";
import { useIsDesktop } from "@/components/shell/window-manager";
import { getProjects } from "@/data/registry/store";
import { projectLabel } from "@/features/projects/portfolio";
import { RECRUITER_SEQUENCE } from "@/features/recruiter/flagship-content";
import { ProjectScreens } from "@/features/projects/project-screens";
import { MODE_ACCENT } from "@/features/projects/accent";
import { ProjectActionBar } from "@/features/projects/project-action-bar";
import type { ProjectActions } from "@/features/projects/project-actions";
import { EvidenceLinks } from "@/features/projects/evidence-links";
import {
  getCaseStudy,
  type CaseStudyPoint,
} from "@/features/projects/case-studies";
import type {
  DecisionsLayer,
  EvidenceLayer,
  EvolutionLayer,
  ProjectViewModel,
} from "@/features/projects/view-model";

interface RecruiterCompositionProps {
  model: ProjectViewModel;
  actions?: ProjectActions;
  onSelectProject?: (projectId: string) => void;
  onLaunchLive?: () => void;
  onInspect?: () => void;
}

const SECTION_TITLE =
  "font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted";

function Points({ points }: { points: CaseStudyPoint[] }) {
  return (
    <ul className="space-y-3">
      {points.map((point) => (
        <li key={point.title} className="space-y-1">
          <p className="text-sm font-medium text-observatory-ink">
            {point.title}
          </p>
          <p className="text-sm leading-6 text-observatory-muted">
            {point.detail}
          </p>
          {point.qualifier ? (
            <p className="font-mono text-[11px] text-observatory-muted">
              {point.qualifier}
            </p>
          ) : null}
          <EvidenceLinks links={point.evidence} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Recruiter's project detail: the case for the project. Level 1 is a compact
 * snapshot, with the contribution and one proof, that is always visible; Level 2
 * (capabilities, decisions and further evidence) opens on request. Everything shown comes from the registry (through the view model) or
 * the authored case study, and what is missing is said to be missing.
 */
export function RecruiterProjectComposition({
  model,
  actions,
  onSelectProject,
  onLaunchLive,
  onInspect,
}: RecruiterCompositionProps) {
  const { header, mode } = model;
  const accent = MODE_ACCENT[mode];
  const study = getCaseStudy(model.projectId);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wide = useIsDesktop();
  const headingId = `project-${model.projectId}-heading`;

  const evidence = model.layers.find(
    (layer): layer is EvidenceLayer => layer.kind === "evidence",
  );
  const decisions = model.layers.find(
    (layer): layer is DecisionsLayer => layer.kind === "decisions",
  );
  const history = model.layers.find(
    (layer): layer is EvolutionLayer => layer.kind === "evolution",
  );
  const stack = evidence?.technologies ?? [];
  const registryDecisions = decisions?.items ?? [];
  const studyDecisions = study?.decisions ?? [];

  const links = study?.evidence ?? [];
  const hasEvidence =
    links.length > 0 || (study?.evidenceNotes?.length ?? 0) > 0;
  const title = `${header.name}${header.versionLabel ? ` ${header.versionLabel}` : ""}`;

  const tags =
    stack.length > 0 ? (
      <ul aria-label="Tech stack" className="flex flex-wrap gap-1.5">
        {stack.map((item) => (
          <li
            key={item}
            className="rounded-md border border-white/10 px-2 py-0.5 font-mono text-[11px] text-observatory-ink"
          >
            {item}
          </li>
        ))}
      </ul>
    ) : (
      <p className="font-mono text-[11px] text-observatory-muted">
        Tech stack not recorded yet.
      </p>
    );
  const versions =
    history && history.nodes.length > 1 ? (
      <nav aria-label="Version history" className="space-y-1">
        <p className={SECTION_TITLE}>Version history</p>
        <ol className="flex flex-wrap gap-1.5">
          {history.nodes.map((node) => (
            <li key={node.id}>
              {node.isCurrent ? (
                <span
                  aria-current="true"
                  className={`inline-flex rounded-md border px-2 py-0.5 font-mono text-[11px] ${accent.border} ${accent.text}`}
                >
                  {node.versionLabel ?? node.name} · {node.statusLabel}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectProject?.(node.id)}
                  disabled={!onSelectProject}
                  className="inline-flex rounded-md border border-white/10 px-2 py-0.5 font-mono text-[11px] text-observatory-muted hover:text-observatory-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                >
                  {node.versionLabel ?? node.name} · {node.statusLabel}
                </button>
              )}
            </li>
          ))}
        </ol>
      </nav>
    ) : null;
  const actionBar = actions ? (
    <ProjectActionBar
      actions={actions}
      mode={mode}
      name={title}
      onLaunchLive={onLaunchLive}
      onInspect={onInspect}
    />
  ) : null;
  const more = (
    <section className="rounded-xl border border-white/10">
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-4 py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current"
        >
          <span className="text-sm text-observatory-ink">
            More evidence and decisions
          </span>
          <span aria-hidden="true" className={accent.text}>
            {open ? "−" : "+"}
          </span>
        </button>
      </h3>

      {open ? (
        <div
          id={panelId}
          className="space-y-5 border-t border-white/10 px-4 py-4"
        >
          {study?.evolution ? (
            <div className="space-y-1.5">
              <h4 className={SECTION_TITLE}>How it got here</h4>
              <p className="text-sm leading-6 text-observatory-ink">
                {study.evolution}
              </p>
            </div>
          ) : null}

          {study?.capabilities?.length ? (
            <div className="space-y-2">
              <h4 className={SECTION_TITLE}>What it demonstrates</h4>
              <Points points={study.capabilities} />
            </div>
          ) : null}

          {registryDecisions.length > 0 ? (
            <div className="space-y-2">
              <h4 className={SECTION_TITLE}>Decisions that shaped it</h4>
              <ul className="space-y-2">
                {registryDecisions.map((item) => (
                  <li
                    key={item.identifier ?? item.name}
                    className="space-y-0.5"
                  >
                    <p className="text-sm font-medium text-observatory-ink">
                      {item.name}
                    </p>
                    <p className="text-sm leading-6 text-observatory-muted">
                      {item.summary}
                    </p>
                    {item.sources.length > 0 ? (
                      <EvidenceLinks links={item.sources} />
                    ) : (
                      <p className="font-mono text-[11px] text-observatory-muted">
                        No source linked yet.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              {decisions && decisions.hiddenCount > 0 ? (
                <p className="font-mono text-[11px] text-observatory-muted">
                  +{decisions.hiddenCount} more in Engineer mode
                </p>
              ) : null}
            </div>
          ) : studyDecisions.length > 0 ? (
            <div className="space-y-2">
              <h4 className={SECTION_TITLE}>Decisions that shaped it</h4>
              <Points points={studyDecisions} />
            </div>
          ) : null}

          {hasEvidence ? (
            <div className="space-y-2">
              <h4 className={SECTION_TITLE}>Evidence</h4>
              <EvidenceLinks links={links} />
              {study?.evidenceNotes?.map((note) => (
                <p
                  key={note}
                  className="text-xs leading-5 text-observatory-muted"
                >
                  {note}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-sm leading-6 text-observatory-muted">
              No supporting evidence has been recorded for this project yet.
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
  const at = RECRUITER_SEQUENCE.indexOf(model.projectId);
  const nextId = RECRUITER_SEQUENCE[(at + 1) % RECRUITER_SEQUENCE.length];
  const next =
    at >= 0
      ? getProjects().find((project) => project.id === nextId)
      : undefined;

  if (wide)
    return (
      <article
        aria-labelledby={headingId}
        data-project={model.projectId}
        data-mode={mode}
        data-composition="recruiter"
        className="space-y-5"
      >
        {next && onSelectProject ? (
          <p className="text-right">
            <button
              type="button"
              onClick={() => onSelectProject(next.id)}
              className={`rounded-md border px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${accent.border} ${accent.text}`}
            >
              Next: {projectLabel(next)} <span aria-hidden="true">→</span>
            </button>
          </p>
        ) : null}

        <div className="flex flex-row-reverse flex-wrap items-start gap-6">
          <header className="min-w-0 flex-[1_1_18rem] space-y-3">
            <p className="text-xs text-observatory-muted">
              <span className={accent.text}>{header.statusLabel}</span>
              {evidence?.deployment
                ? ` · ${evidence.deployment.summary}`
                : null}
            </p>
            <h2
              id={headingId}
              className="text-3xl font-semibold tracking-tight text-observatory-ink"
            >
              {title}
            </h2>
            <p className="text-base leading-7 text-observatory-ink">
              {study?.summary ?? header.summary}
            </p>
            {study?.contribution ? (
              <div className="space-y-1">
                <p className={SECTION_TITLE}>My contribution</p>
                <p className="text-sm leading-6 text-observatory-ink">
                  {study.contribution}
                </p>
              </div>
            ) : null}
            {tags}
            {actionBar}
          </header>
          <div className="min-w-0 flex-[2_1_26rem]">
            <ProjectScreens key={model.projectId} model={model} />
          </div>
        </div>

        <dl className="grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-5 border-t border-white/10 pt-5">
          {study?.problem ? (
            <div className="space-y-1">
              <dt className={SECTION_TITLE}>Problem</dt>
              <dd className="text-sm leading-6">{study.problem}</dd>
            </div>
          ) : null}
          {study?.solution ? (
            <div className="space-y-1">
              <dt className={SECTION_TITLE}>Solution</dt>
              <dd className="text-sm leading-6">{study.solution}</dd>
            </div>
          ) : null}
          {study?.proof ? (
            <div className="space-y-1">
              <dt className={SECTION_TITLE}>Proof</dt>
              <dd>
                <EvidenceLinks links={[study.proof]} />
              </dd>
            </div>
          ) : null}
        </dl>
        {versions}
        {more}
      </article>
    );

  return (
    <article
      aria-labelledby={headingId}
      data-project={model.projectId}
      data-mode={mode}
      data-composition="recruiter"
      className="space-y-5"
    >
      <header className="space-y-3">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted">
          <span className={accent.text}>{header.statusLabel}</span>
          {header.statusDetail ? (
            <span className="normal-case tracking-normal">
              {header.statusDetail}
            </span>
          ) : null}
          {evidence?.deployment ? (
            <span className="normal-case tracking-normal">
              {evidence.deployment.summary}
            </span>
          ) : null}
        </p>

        <h2
          id={headingId}
          className="text-2xl font-medium tracking-tight text-observatory-ink"
        >
          {title}
        </h2>

        {study?.problem || study?.solution ? (
          <dl className="space-y-1.5 text-sm leading-6">
            {study.problem ? (
              <div>
                <dt className={`${SECTION_TITLE} inline`}>Problem </dt>
                <dd className="inline text-observatory-ink/90">
                  {study.problem}
                </dd>
              </div>
            ) : null}
            {study.solution ? (
              <div>
                <dt className={`${SECTION_TITLE} inline`}>Solution </dt>
                <dd className="inline text-observatory-ink/90">
                  {study.solution}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <p className="text-sm leading-6 text-observatory-ink/90">
            {header.summary}
          </p>
        )}

        <div className="space-y-1.5 text-sm leading-6">
          <p>
            <span className={`${SECTION_TITLE} mr-2`}>My contribution</span>
            {study?.contribution ? (
              <span className="text-observatory-ink">{study.contribution}</span>
            ) : (
              <span className="text-observatory-muted">
                Not recorded for this project yet.
              </span>
            )}
          </p>
          {study?.proof ? (
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className={SECTION_TITLE}>Proof</span>
              <EvidenceLinks links={[study.proof]} />
            </div>
          ) : null}
        </div>

        {tags}

        {versions}

        {actionBar}
      </header>
      <ProjectScreens key={model.projectId} model={model} />

      {more}
    </article>
  );
}
