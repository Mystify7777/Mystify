import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CATEGORY_INTEGRITY,
  getCategoryIntegrityExamples,
  getRecruiterQuickSignals,
  RECRUITER_CREDENTIALS,
  RECRUITER_IDENTITY,
} from "@/features/recruiter/recruiter-content";
import type { RegistryCounts } from "@/data/registry/store";
import type { ProjectRecord } from "@/data/registry/types";

const counts: RegistryCounts = {
  projects: 6,
  constraints: 14,
  tradeoffs: 11,
  observations: 10,
  patterns: 1,
  discoveries: 0,
};

afterEach(() => {
  vi.useRealTimers();
});

describe("recruiter content contracts", () => {
  it("exposes the locked identity and credentials", () => {
    expect(RECRUITER_IDENTITY).toMatchObject({
      name: "ARYAN KUMAR",
      role: "Software Engineer",
      institution: "BCET Durgapur",
      graduationYear: "2026",
      engineeringIdentity: "Category Integrity",
    });
    expect(RECRUITER_CREDENTIALS).toEqual([
      {
        label: "Education",
        value: "B.Tech CSE · BCET Durgapur · 2026",
      },
      {
        label: "Credential",
        value: "CGPA 8.4 · SIH 2024 Software Grand Finale Participant",
      },
    ]);
    expect(RECRUITER_IDENTITY.thesis).toContain(
      "Each project in this portfolio has its own record.",
    );
    expect(CATEGORY_INTEGRITY.statement).toBe(
      "Different kinds of truth remain separate so each can stay honest in its own domain.",
    );
  });

  it("says not available instead of showing a zero", () => {
    const empty = { ...counts, constraints: 0, tradeoffs: 0, observations: 0 };

    expect(getRecruiterQuickSignals(empty).map((s) => s.value)).toEqual([
      6,
      "Not available",
      "Not available",
      "Not available",
    ]);
  });

  it("keeps only canonical project evidence and limits it to three examples", () => {
    const projects = [
      {
        id: "one",
        name: "One",
        thesis: "One thesis",
        engineeringIdentity: "One identity",
      },
      {
        id: "missing-thesis",
        name: "Missing Thesis",
        engineeringIdentity: "Identity",
      },
      {
        id: "two",
        name: "Two",
        thesis: "Two thesis",
        engineeringIdentity: "Two identity",
      },
      {
        id: "three",
        name: "Three",
        thesis: "Three thesis",
        engineeringIdentity: "Three identity",
      },
      {
        id: "four",
        name: "Four",
        thesis: "Four thesis",
        engineeringIdentity: "Four identity",
      },
    ] as unknown as readonly ProjectRecord[];

    expect(getCategoryIntegrityExamples(projects)).toEqual([
      {
        projectId: "one",
        projectName: "One",
        thesis: "One thesis",
        engineeringIdentity: "One identity",
      },
      {
        projectId: "two",
        projectName: "Two",
        thesis: "Two thesis",
        engineeringIdentity: "Two identity",
      },
      {
        projectId: "three",
        projectName: "Three",
        thesis: "Three thesis",
        engineeringIdentity: "Three identity",
      },
    ]);
  });
});
