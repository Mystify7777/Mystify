import React from "react";
import { ProjectScreens } from "@/features/projects/project-screens";
import { ExplorerProjectDetail } from "@/features/explorer/explorer-project-detail";
import { EvolutionChain } from "@/features/projects/evolution-chain";
import { MODE_ACCENT } from "@/features/projects/accent";
import {
  ArchitectureBody,
  ConstraintsBody,
  DecisionsBody,
  EvidenceBody,
} from "@/features/projects/layer-bodies";
import { InvestigationCallout } from "@/features/projects/investigation-callout";
import { LayerSection } from "@/features/projects/layer-section";
import { RecruiterProjectComposition } from "@/features/projects/recruiter-composition";
import { ProjectActionBar } from "@/features/projects/project-action-bar";
import type { ProjectActions } from "@/features/projects/project-actions";
import { ProjectVisualizationView } from "@/features/projects/project-visualization";
import type {
  ProjectLayer,
  ProjectViewModel,
} from "@/features/projects/view-model";

interface ProjectViewProps {
  model: ProjectViewModel;
  onSelectProject?: (projectId: string) => void;
  /** What the visitor can do with this project; omitted: no action bar. */
  actions?: ProjectActions;
  onLaunchLive?: () => void;
  onInspect?: () => void;
}

function LayerBody({
  layer,
  onSelectProject,
}: {
  layer: ProjectLayer;
  onSelectProject?: (projectId: string) => void;
}) {
  switch (layer.kind) {
    case "architecture":
      return <ArchitectureBody layer={layer} />;
    case "decisions":
      return <DecisionsBody layer={layer} />;
    case "constraints":
      return <ConstraintsBody layer={layer} />;
    case "evidence":
      return <EvidenceBody layer={layer} />;
    case "evolution":
      return <EvolutionChain layer={layer} onSelectProject={onSelectProject} />;
  }
}

/**
 * The one project renderer. Every project, in every mode, passes through this
 * component; nothing here knows which project it is showing. Explorer has its
 * own composition of the same view model.
 *
 * Reading order in the other modes is the locked chain:
 * entry question → thesis → engineering identity → capability →
 * visualization → deeper layers.
 */
export function ProjectView({
  model,
  onSelectProject,
  actions,
  onLaunchLive,
  onInspect,
}: ProjectViewProps) {
  // Recruiter has its own composition: the case for the project, not the
  // technical layer sequence. Explorer and Engineer keep the shared layers.
  if (model.mode === "recruiter") {
    return (
      <RecruiterProjectComposition
        model={model}
        actions={actions}
        onSelectProject={onSelectProject}
        onLaunchLive={onLaunchLive}
        onInspect={onInspect}
      />
    );
  }

  const { header, opening, visualization, layers, mode } = model;
  const accent = MODE_ACCENT[mode];
  // Engineer opens on the decisions, where the sources are; the rest wait.
  const leadLayer =
    layers.find((layer) => layer.kind === "decisions" && !layer.emptyMessage) ??
    layers[0];
  const headingId = `project-${model.projectId}-heading`;

  if (mode === "explorer") {
    return (
      <ExplorerProjectDetail
        model={model}
        onSelectProject={onSelectProject}
        actions={actions}
        onLaunchLive={onLaunchLive}
        onInspect={onInspect}
      />
    );
  }

  return (
    <article
      aria-labelledby={headingId}
      data-project={model.projectId}
      data-mode={mode}
      className="space-y-6"
    >
      <header className="space-y-2">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted">
          <span>
            {header.name}
            {header.versionLabel ? ` ${header.versionLabel}` : ""}
          </span>
          <span className={accent.text}>{header.statusLabel}</span>
          {header.statusDetail ? (
            <span className="normal-case tracking-normal">
              {header.statusDetail}
            </span>
          ) : null}
        </p>

        <h2
          id={headingId}
          className="text-2xl font-medium tracking-tight text-observatory-ink"
        >
          {opening.entryQuestion ?? header.name}
        </h2>

        {opening.thesis ? (
          <p className="text-sm leading-6 text-observatory-ink/90">
            <span className="mr-2 font-mono text-[11px] uppercase tracking-[0.16em] text-observatory-muted">
              Thesis
            </span>
            {opening.thesis}
          </p>
        ) : null}

        {opening.engineeringIdentity ? (
          <p className={`font-mono text-xs ${accent.text}`}>
            {opening.engineeringIdentity}
          </p>
        ) : null}

        {opening.capability ? (
          <p className="text-sm leading-6 text-observatory-muted">
            {opening.capability}
          </p>
        ) : null}

        <p className="text-xs leading-5 text-observatory-muted">
          {header.summary}
        </p>

        {actions ? (
          <ProjectActionBar
            actions={actions}
            mode={mode}
            onLaunchLive={onLaunchLive}
            onInspect={onInspect}
            name={header.name}
          />
        ) : null}
      </header>

      <InvestigationCallout
        projectId={model.projectId}
        onOpen={actions?.investigations && onInspect ? onInspect : undefined}
      />

      <ProjectVisualizationView
        visualization={visualization}
        mode={mode}
        onSelectProject={onSelectProject}
      />
      <ProjectScreens key={model.projectId} model={model} />

      <div className="space-y-3">
        {layers.map((layer) => (
          <LayerSection
            key={layer.id}
            layer={layer}
            defaultOpen={layer === leadLayer}
          >
            <LayerBody layer={layer} onSelectProject={onSelectProject} />
          </LayerSection>
        ))}
      </div>
    </article>
  );
}
