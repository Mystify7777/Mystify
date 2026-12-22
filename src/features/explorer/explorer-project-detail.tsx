import React from "react";
import { ProjectScreens } from "@/features/projects/project-screens";
import { getProjects } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";
import { investigationsFor } from "@/features/engineer/engine-room/investigation/registry";
import {
  buildExplorerProjects,
  buildRelated,
  techKey,
  type ExplorerProject,
} from "@/features/explorer/explorer-model";
import { ACCENT, FOCUS, TRANSITION } from "@/features/explorer/explorer-styles";
import { EvolutionChain } from "@/features/projects/evolution-chain";
import {
  ArchitectureBody,
  ConstraintsBody,
  DecisionsBody,
  EvidenceBody,
} from "@/features/projects/layer-bodies";
import { LayerSection } from "@/features/projects/layer-section";
import { ProjectActionBar } from "@/features/projects/project-action-bar";
import type { ProjectActions } from "@/features/projects/project-actions";
import { ProjectVisualizationView } from "@/features/projects/project-visualization";
import type { ProjectViewModel } from "@/features/projects/view-model";

export interface ExplorerProjectDetailProps {
  model: ProjectViewModel;
  onSelectProject?: (projectId: string) => void;
  actions?: ProjectActions;
  onLaunchLive?: () => void;
  onInspect?: () => void;
  /** Defaults to the canonical registry; injectable for tests. */
  projects?: readonly ProjectRecord[];
}

const SECTION_TITLE = `font-mono text-[11px] uppercase tracking-[0.16em] ${ACCENT.text}`;
const NOTE = "text-xs leading-5 text-observatory-muted";
const BUTTON = `min-h-9 rounded-lg border px-3 py-1.5 font-mono text-[11px] text-observatory-ink hover:bg-white/5 [@media(pointer:coarse)]:min-h-11 ${TRANSITION} ${FOCUS}`;

/**
 * Which technologies each version's record lists, side by side. It compares
 * the lists and nothing else: it is not a dependency history.
 */
function StackByVersion({ versions }: { versions: ExplorerProject[] }) {
  const labels = new Map<string, string>();
  for (const version of versions) {
    for (const technology of version.technologies) {
      if (!labels.has(techKey(technology)))
        labels.set(techKey(technology), technology);
    }
  }
  // A version with nothing listed would read as "uses none of these".
  if (versions.some((version) => version.technologies.length === 0))
    return null;

  return (
    <table className="w-full border-collapse text-xs">
      <caption className={`mb-2 text-left ${NOTE}`}>
        Technologies listed for each version. A dash means the record does not
        list it, not that it is unused.
      </caption>
      <thead>
        <tr className="border-b border-white/15 font-mono text-[11px] text-observatory-muted">
          <th scope="col" className="py-1.5 text-left font-normal">
            Technology
          </th>
          {versions.map((version) => (
            <th
              key={version.id}
              scope="col"
              className="w-12 py-1.5 text-center font-normal sm:w-20"
            >
              {version.versionLabel ?? version.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[...labels].map(([key, label]) => (
          <tr key={key} className="border-b border-white/5">
            <th
              scope="row"
              className="py-1.5 text-left font-normal text-observatory-ink"
            >
              {label}
            </th>
            {versions.map((version) => {
              const listed = version.technologies.some(
                (technology) => techKey(technology) === key,
              );
              return (
                <td key={version.id} className="py-1.5 text-center">
                  <span
                    aria-hidden="true"
                    className={
                      listed ? ACCENT.text : "text-observatory-muted/50"
                    }
                  >
                    {listed ? "●" : "–"}
                  </span>
                  <span className="sr-only">
                    {listed ? "Listed" : "Not listed"}
                  </span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Explorer's composition of the shared project detail: what the project is,
 * what it is made of, how it developed and what it connects to. It reads the
 * same view model and registry records as every other mode. No project has
 * authored imagery yet, so its visuals are drawn from recorded facts.
 */
export function ExplorerProjectDetail({
  model,
  onSelectProject,
  actions,
  onLaunchLive,
  onInspect,
  projects: records,
}: ExplorerProjectDetailProps) {
  const { header, opening, visualization, layers, mode, projectId } = model;
  const source = records ?? getProjects();
  const projects = buildExplorerProjects(source, {
    getProject: (id) => source.find((record) => record.id === id),
  });
  const current = projects.find((project) => project.id === projectId);
  const related = current ? buildRelated(current, projects) : null;

  const architecture = layers.find((layer) => layer.kind === "architecture");
  const evolution = layers.find((layer) => layer.kind === "evolution");
  const technologies =
    layers.find((layer) => layer.kind === "evidence")?.technologies ?? [];
  const deeper = layers.filter(
    (layer) =>
      layer.kind === "decisions" ||
      layer.kind === "constraints" ||
      layer.kind === "evidence",
  );

  const versions = (current?.evolution ?? []).flatMap(
    (node) => projects.find((project) => project.id === node.id) ?? [],
  );
  const latest = versions[versions.length - 1];
  const investigations = investigationsFor(projectId);
  const label = current?.label ?? header.name;
  const headingId = `project-${projectId}-heading`;

  return (
    <article
      aria-labelledby={headingId}
      data-project={projectId}
      data-mode={mode}
      data-composition="explorer"
      className="space-y-7"
    >
      <header className="space-y-3 rounded-xl border border-observatory-violet/30 bg-observatory-panel p-4">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted">
          <span className={ACCENT.text}>{header.statusLabel}</span>
          {header.statusDetail ? (
            <span className="normal-case tracking-normal">
              {header.statusDetail}
            </span>
          ) : null}
        </p>
        <h2
          id={headingId}
          className="text-3xl font-medium tracking-tight text-observatory-ink"
        >
          {header.name}
          {header.versionLabel ? (
            <span className={`ml-2 ${ACCENT.text}`}>{header.versionLabel}</span>
          ) : null}
        </h2>
        {opening.engineeringIdentity ? (
          <p className={`font-mono text-xs ${ACCENT.text}`}>
            {opening.engineeringIdentity}
          </p>
        ) : null}
        <p className="text-sm leading-6 text-observatory-ink/90">
          {header.summary}
        </p>

        {latest ? (
          latest.id === projectId ? (
            <p data-version-position="latest" className={NOTE}>
              Latest of {versions.length} recorded versions.
            </p>
          ) : (
            <div
              data-version-position="earlier"
              className="flex flex-wrap items-center gap-2"
            >
              <p className={NOTE}>An earlier version, kept in the archive.</p>
              {onSelectProject ? (
                <button
                  type="button"
                  onClick={() => onSelectProject(latest.id)}
                  className={`${BUTTON} ${ACCENT.border}`}
                >
                  Go to the latest: {latest.label}
                </button>
              ) : null}
            </div>
          )
        ) : null}

        {actions ? (
          <ProjectActionBar
            actions={actions}
            mode={mode}
            onLaunchLive={onLaunchLive}
            onInspect={onInspect}
            name={label}
          />
        ) : null}
      </header>
      <ProjectScreens key={model.projectId} model={model} />

      <ProjectVisualizationView
        visualization={visualization}
        mode={mode}
        onSelectProject={onSelectProject}
      />

      {opening.entryQuestion || opening.thesis || opening.capability ? (
        <section aria-label="Overview" className="space-y-2">
          <h3 className={SECTION_TITLE}>The question behind it</h3>
          {opening.entryQuestion ? (
            <p className="text-lg leading-7 text-observatory-ink">
              {opening.entryQuestion}
            </p>
          ) : null}
          {opening.thesis ? (
            <p className="text-sm leading-6 text-observatory-muted">
              {opening.thesis}
            </p>
          ) : null}
          {opening.capability ? (
            <p className="text-sm leading-6 text-observatory-muted">
              {opening.capability}
            </p>
          ) : null}
        </section>
      ) : null}

      <section aria-label="Composition" className="space-y-3">
        <h3 className={SECTION_TITLE}>What it is made of</h3>
        {technologies.length > 0 ? (
          <ul aria-label="Technologies used" className="flex flex-wrap gap-2">
            {technologies.map((technology) => (
              <li
                key={technology}
                className="rounded-lg border border-white/10 px-2 py-1 font-mono text-[11px] text-observatory-ink"
              >
                {technology}
              </li>
            ))}
          </ul>
        ) : (
          <p className={NOTE}>
            No technologies are recorded for this project yet.
          </p>
        )}
        {architecture ? <ArchitectureBody layer={architecture} /> : null}
      </section>

      {evolution ? (
        <section
          aria-label="Evolution"
          data-layer="evolution"
          className="space-y-3"
        >
          <h3 className={SECTION_TITLE}>How it developed</h3>
          <EvolutionChain layer={evolution} onSelectProject={onSelectProject} />
          <StackByVersion versions={versions} />
        </section>
      ) : null}

      <div className="space-y-3">
        {deeper.map((layer, index) => (
          <LayerSection key={layer.id} layer={{ ...layer, number: index + 1 }}>
            {layer.kind === "decisions" ? (
              <DecisionsBody layer={layer} />
            ) : layer.kind === "constraints" ? (
              <ConstraintsBody layer={layer} />
            ) : (
              <EvidenceBody layer={layer} />
            )}
          </LayerSection>
        ))}
      </div>

      {related && related.sharedTechnology.length > 0 ? (
        <section aria-label="Related by technology" className="space-y-2">
          <h3 className={SECTION_TITLE}>Related by technology</h3>
          <p className={NOTE}>
            Projects listing several of the same technologies. This is an
            overlap in the registry, not a claim about similar design.
          </p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-2">
            {related.sharedTechnology.map((item) => {
              const text = (
                <>
                  <span className="block text-sm text-observatory-ink">
                    {item.label}
                  </span>
                  <span className={`mt-1 block ${NOTE}`}>
                    Shares {item.sharedTechnologies.join(", ")}
                  </span>
                </>
              );
              const box =
                "block h-full w-full rounded-lg border border-white/10 p-3 text-left";
              return (
                <li key={item.id}>
                  {onSelectProject ? (
                    <button
                      type="button"
                      data-related-project={item.id}
                      onClick={() => onSelectProject(item.id)}
                      className={`${box} hover:bg-white/5 ${TRANSITION} ${FOCUS}`}
                    >
                      {text}
                    </button>
                  ) : (
                    <div className={box}>{text}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {onInspect && investigations.length > 0 ? (
        <section aria-label="Deeper inspection" className="space-y-2">
          <h3 className={SECTION_TITLE}>Look deeper</h3>
          <ul className="space-y-2">
            {investigations.map((item) => (
              <li key={item.id}>
                <p className="text-sm text-observatory-ink">{item.title}</p>
                <p className={NOTE}>{item.question}</p>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onInspect}
            className={`${BUTTON} ${ACCENT.border}`}
          >
            Go to the Engine Room for {label}
          </button>
        </section>
      ) : null}
    </article>
  );
}
