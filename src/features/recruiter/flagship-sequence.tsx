import { getProjects } from "@/data/registry/store";
import { FlagshipCard } from "@/features/recruiter/flagship-card";
import {
  getRecruiterCardModels,
  type FlagshipCardModel,
} from "@/features/recruiter/flagship-content";

interface FlagshipSequenceProps {
  onViewProject?: (projectId: string) => void;
  /** Injectable for tests; defaults to the canonical registry. */
  models?: readonly FlagshipCardModel[];
}

export function FlagshipSequence({
  onViewProject,
  models = getRecruiterCardModels(getProjects()),
}: FlagshipSequenceProps) {
  if (models.length === 0) return null;

  return (
    <section aria-labelledby="recruiter-flagships-heading">
      <h2
        id="recruiter-flagships-heading"
        className="font-mono text-xs uppercase tracking-[0.2em] text-observatory-muted"
      >
        Featured projects
      </h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {models.map((model) => (
          <FlagshipCard
            key={model.projectId}
            model={model}
            onViewProject={onViewProject}
          />
        ))}
      </div>
    </section>
  );
}
