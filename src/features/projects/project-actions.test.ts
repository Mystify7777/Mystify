import { describe, expect, it } from "vitest";
import type { ProjectRecord } from "@/data/registry/types";
import { project } from "@/features/projects/fixtures";
import { buildProjectActions } from "@/features/projects/project-actions";

const site = (url?: string) => ({
  platform: "VERCEL" as const,
  environment: "PRODUCTION" as const,
  url,
});
const deployed = (overrides: Partial<ProjectRecord> = {}) =>
  project({
    deploymentStatus: "VERIFIED_LIVE",
    deployment: site("https://atlas.example.com"),
    ...overrides,
  });

describe("project actions", () => {
  it("offers launch only for a verified deployment with an https URL", () => {
    expect(buildProjectActions(deployed()).live?.url).toBe(
      "https://atlas.example.com",
    );
    for (const record of [
      deployed({ deploymentStatus: "URL_RECORDED" }),
      deployed({ deploymentStatus: "NOT_DEPLOYED" }),
      deployed({ deployment: site("http://atlas.example.com") }),
      deployed({ deployment: site("javascript:alert(1)") }),
      deployed({ deployment: undefined }),
      project(),
    ]) {
      expect(buildProjectActions(record).live).toBeNull();
    }
  });

  it("keeps a recorded-but-unverified URL out of the launch action", () => {
    const actions = buildProjectActions(
      deployed({ deploymentStatus: "URL_RECORDED" }),
    );
    expect(actions.live).toBeNull();
    expect(actions.recordedUrl).toBe("https://atlas.example.com");
    // A verified one is the live action, never also a "recorded" link.
    expect(buildProjectActions(deployed()).recordedUrl).toBeNull();
  });

  it("builds a repository link only from what the registry holds", () => {
    expect(
      buildProjectActions(
        project({ repository: { host: "GITHUB", owner: "me", repo: "atlas" } }),
      ).repository,
    ).toEqual({ label: "GitHub", url: "https://github.com/me/atlas" });
    expect(
      buildProjectActions(project({ repository: { host: "GITHUB" } }))
        .repository,
    ).toBeNull();
    expect(
      buildProjectActions(project({ repository: { host: "NONE" } })).repository,
    ).toBeNull();
    expect(buildProjectActions(project()).repository).toBeNull();
  });

  it("lists other links once, safe ones only, apart from the main actions", () => {
    const actions = buildProjectActions(
      deployed({
        repository: { host: "GITHUB", owner: "me", repo: "atlas" },
        links: [
          { type: "DEMO", url: "https://atlas.example.com" },
          { type: "OTHER", url: "https://github.com/me/atlas" },
          { type: "DOCUMENTATION", url: "https://docs.example.com" },
          { type: "DOCUMENTATION", url: "https://docs.example.com" },
          { type: "OTHER", url: "javascript:alert(1)" },
        ],
      }),
    );
    expect(actions.links.map((link) => link.url)).toEqual([
      "https://docs.example.com",
    ]);
  });

  it("counts authored investigations from the Engine Room, and nothing else", () => {
    expect(
      buildProjectActions(project({ id: "halotask" })).investigations,
    ).toBe(1);
    expect(buildProjectActions(project({ id: "atlas" })).investigations).toBe(
      0,
    );
  });
});
