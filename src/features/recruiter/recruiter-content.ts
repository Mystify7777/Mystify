import { PROFILE_LINKS } from "@/data/profile/links";
import type { RegistryCounts } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";

export const RECRUITER_IDENTITY = {
  name: "ARYAN KUMAR",
  role: "Software Engineer",
  institution: "BCET Durgapur",
  graduationYear: "2026",
  thesis:
    "Each project in this portfolio has its own record. Open one to see what it is, the question behind it, and what has been recorded so far.",
  engineeringIdentity: "Category Integrity",
  engineeringPrinciple:
    "Different kinds of truth remain separate so each can stay honest in its own domain.",
} as const;

export const RECRUITER_RESUME_PATH = "/resume.pdf";

export const RECRUITER_CREDENTIALS = [
  {
    label: "Education",
    value: "B.Tech CSE · BCET Durgapur · 2026",
  },
  {
    label: "Credential",
    value: "CGPA 8.4 · SIH 2024 Software Grand Finale Participant",
  },
] as const;

export const CATEGORY_INTEGRITY = {
  title: "Engineering Identity",
  statement:
    "Different kinds of truth remain separate so each can stay honest in its own domain.",
} as const;

export const RECRUITER_CONTACT = {
  headline: "Interested in working together?",
  responseTime: "Typically within 48 hours",
  links: PROFILE_LINKS,
} as const;

// Only display categories with recorded evidence.
export function getRecruiterQuickSignals(counts: RegistryCounts) {
  return [
    { label: "Projects", value: counts.projects },
    { label: "Constraints", value: counts.constraints },
    { label: "Tradeoffs", value: counts.tradeoffs },
    { label: "Observations", value: counts.observations },
  ].filter((signal) => signal.value > 0);
}

export function getCategoryIntegrityExamples(
  projects: readonly ProjectRecord[],
) {
  return projects
    .filter(
      (project) =>
        Boolean(project.thesis) && Boolean(project.engineeringIdentity),
    )
    .slice(0, 3)
    .map((project) => ({
      projectId: project.id,
      projectName: project.name,
      thesis: project.thesis as string,
      engineeringIdentity: project.engineeringIdentity as string,
    }));
}
