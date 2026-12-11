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

// An empty collection means nothing has been recorded, not a measured zero.
const NOT_AVAILABLE = "Not available";
const orNotAvailable = (count: number) => (count > 0 ? count : NOT_AVAILABLE);
const bootCount = (count: number, noun: string) =>
  count > 0 ? `${count} ${noun}` : `${noun} not available`;

export function getRecruiterBootSteps(counts: RegistryCounts) {
  return [
    "initializing observatory...",
    `loading knowledge graph... ${bootCount(counts.projects, "projects")} · ${bootCount(counts.constraints, "constraints")} · ${bootCount(counts.tradeoffs, "tradeoffs")}`,
    "visitor context: unknown",
    "rendering truth layer... complete",
    "select your lens",
  ] as const;
}

export const RECRUITER_CREDENTIALS = [
  {
    label: "Education",
    value: "B.Tech CSE · BCET Durgapur · 2026",
  },
  {
    label: "Credential",
    value: "CGPA 8.4 · SIH 2024 Finalist",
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
  links: [
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/aryan-kumar-mystify7777",
    },
    { label: "GitHub", href: "https://github.com/Mystify7777" },
  ],
} as const;

export function getRecruiterQuickSignals(counts: RegistryCounts) {
  return [
    { label: "Projects", value: orNotAvailable(counts.projects) },
    { label: "Constraints", value: orNotAvailable(counts.constraints) },
    { label: "Tradeoffs", value: orNotAvailable(counts.tradeoffs) },
    { label: "Observations", value: orNotAvailable(counts.observations) },
  ];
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

export function scheduleRecruiterBootStep(
  callback: () => void,
  delayMs: number,
): () => void {
  const timer = setTimeout(callback, delayMs);
  return () => clearTimeout(timer);
}
