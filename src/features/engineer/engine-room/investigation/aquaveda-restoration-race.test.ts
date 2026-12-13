import { describe, expect, it } from "vitest";
import { getProject } from "@/data/registry/store";
import {
  refreshAccepted,
  restorationRace,
  restorationScenarios,
} from "./content/aquaveda-restoration-race";
import { halotaskQueuePromise } from "./content/halotask-queue-promise";
import { INVESTIGATIONS, investigationsFor } from "./registry";

describe("investigation content", () => {
  it("refers to projects by id and they exist", () => {
    for (const item of INVESTIGATIONS)
      expect(getProject(item.projectId), item.id).toBeDefined();
    expect(investigationsFor("aquaveda-v2")).toEqual([restorationRace]);
    expect(investigationsFor("aquaveda-v0")).toEqual([]);
    expect(INVESTIGATIONS).toContain(halotaskQueuePromise);
  });

  it("backs every step with evidence pinned to a full revision and a line anchor", () => {
    const { repository, revision } = restorationRace.source;
    expect(revision).toMatch(/^[0-9a-f]{40}$/);
    expect(restorationRace.steps.length).toBeGreaterThan(0);
    for (const step of restorationRace.steps) {
      expect(step.evidence.length, step.id).toBeGreaterThan(0);
      for (const link of step.evidence) {
        expect(
          link.href.startsWith(`${repository}/blob/${revision}/`),
          link.href,
        ).toBe(true);
        expect(link.href).toMatch(/#L\d+(-L\d+)?$/);
      }
    }
    expect(new Set(restorationRace.steps.map((step) => step.id)).size).toBe(
      restorationRace.steps.length,
    );
  });

  it("claims no runs, telemetry or observation it does not have", () => {
    expect(restorationRace.verification.lines).toEqual([]);
    expect(restorationRace.limits.join(" ")).toMatch(/No tests were run/);
    expect(JSON.stringify(restorationRace)).not.toMatch(
      /\bobserved\b|\blive\b|telemetry/i,
    );
  });
});

describe("repository identity", () => {
  it("names the same repository as the registry record for its project", () => {
    const repository = getProject(restorationRace.projectId)?.repository;
    expect(repository).toBeDefined();
    const expected = `https://github.com/${repository!.owner}/${repository!.repo}`;
    expect(restorationRace.source.repository).toBe(expected);
    for (const step of restorationRace.steps) {
      for (const link of step.evidence)
        expect(link.href.startsWith(`${expected}/blob/`), link.href).toBe(true);
    }
  });

  it("no longer carries a repository-mismatch limit now that the registry agrees", () => {
    expect(restorationRace.limits.join(" ")).not.toMatch(
      /not been reconciled|different repository/,
    );
  });
});

describe("restoration model", () => {
  const scenario = (id: string) =>
    restorationScenarios.find((item) => item.id === id)!;
  const frame = (scenarioId: string, id: string) =>
    scenario(scenarioId).frames.find((item) => item.id === id)!;
  const accepted = (scenarioId: string, frameId: string, sessionId: string) => {
    const item = frame(scenarioId, frameId);
    return refreshAccepted(
      item.account,
      item.generation,
      item.sessions.find((s) => s.id === sessionId)!,
    );
  };

  it("removes S0 when a successful Admin lift completes, because the winner awaits cleanup", () => {
    expect(frame("cleanup-succeeds", "read").sessions.map((s) => s.id)).toEqual(
      ["S0"],
    );
    expect(frame("cleanup-succeeds", "lift").sessions).toEqual([]);
    expect(frame("cleanup-succeeds", "lift").generation).toBe(1);
  });

  it("creates S1 at the new generation on login and keeps it when the stale worker resumes", () => {
    expect(frame("cleanup-succeeds", "login").sessions).toEqual([
      { id: "S1", generation: 1 },
    ]);
    expect(accepted("cleanup-succeeds", "login", "S1")).toBe(true);
    expect(frame("cleanup-succeeds", "resume").sessions).toEqual(
      frame("cleanup-succeeds", "login").sessions,
    );
    expect(accepted("cleanup-succeeds", "resume", "S1")).toBe(true);
  });

  it("keeps a failed cleanup as its own scenario: S0 stays stored but is rejected, then reconciliation removes it", () => {
    expect(frame("cleanup-fails", "lift").sessions.map((s) => s.id)).toEqual([
      "S0",
    ]);
    expect(accepted("cleanup-fails", "lift", "S0")).toBe(false);
    expect(frame("cleanup-fails", "login").sessions.map((s) => s.id)).toEqual([
      "S1",
    ]);
  });

  it("never lists a stored session the refresh rule would accept besides the current generation", () => {
    for (const { frames } of restorationScenarios) {
      for (const item of frames) {
        for (const session of item.sessions) {
          if (refreshAccepted(item.account, item.generation, session))
            expect(session.generation).toBe(item.generation);
        }
      }
    }
  });
});
