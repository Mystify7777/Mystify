import type { FlagshipCardModel } from "@/features/recruiter/flagship-content";

interface FlagshipCardProps {
  model: FlagshipCardModel;
  onViewProject?: (projectId: string) => void;
}

export function FlagshipCard({ model, onViewProject }: FlagshipCardProps) {
  return (
    <article
      aria-labelledby={`flagship-${model.projectId}-signal`}
      data-flagship={model.projectId}
      className="flex h-full flex-col rounded-observatory border border-white/10 bg-observatory-panel p-6 shadow-2xl"
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted">
        {model.name}
      </p>

      <h3
        id={`flagship-${model.projectId}-signal`}
        className="mt-3 text-2xl font-medium tracking-tight text-observatory-ink"
      >
        {model.engineeringIdentity}
      </h3>

      <p className="mt-3 text-sm leading-6 text-observatory-ink/90">
        {model.description}
      </p>

      {model.techLine ? (
        <p className="mt-4 font-mono text-xs text-observatory-muted">
          {model.techLine}
        </p>
      ) : null}

      <div className="my-6">
        <button
          type="button"
          aria-label={`View Project: ${model.name}`}
          onClick={() => onViewProject?.(model.projectId)}
          className="rounded-xl border border-white/10 px-4 py-2 font-mono text-xs text-observatory-ink transition duration-observatory ease-observatory hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber"
        >
          View Project
        </button>
      </div>

      {model.thesis ? (
        <p className="mt-auto border-t border-white/10 pt-4 text-xs leading-5 text-observatory-muted">
          {model.thesis}
        </p>
      ) : null}
    </article>
  );
}
