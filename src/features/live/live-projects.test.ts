import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import {
  getLiveProjects,
  isLiveWindowId,
  liveWindowId,
  siteIconUrl,
} from "./live-projects";

describe("getLiveProjects", () => {
  const projects = getProjects();

  it("lists nothing before a mode is chosen", () => {
    expect(getLiveProjects(projects, null)).toEqual([]);
  });

  it("only lists projects with a recorded https URL", () => {
    const live = getLiveProjects(projects, "explorer");
    expect(live.length).toBeGreaterThan(0);
    for (const item of live) {
      expect(item.url.startsWith("https://")).toBe(true);
    }
    const noUrl = projects.filter((p) => !p.deployment?.url).map((p) => p.id);
    expect(live.some((item) => noUrl.includes(item.projectId))).toBe(false);
  });

  it("marks only VERIFIED_LIVE as verified", () => {
    for (const item of getLiveProjects(projects, "engineer")) {
      const status = projects.find(
        (p) => p.id === item.projectId,
      )?.deploymentStatus;
      expect(item.verified).toBe(status === "VERIFIED_LIVE");
    }
  });

  it("gives Recruiter the featured four in order", () => {
    expect(
      getLiveProjects(projects, "recruiter").map((p) => p.projectId),
    ).toEqual(["aquaveda-v2", "halotask", "cybershield", "stocksphere"]);
  });

  it("drops a project whose URL is not https", () => {
    const bad = projects.map((p) =>
      p.id === "cybershield"
        ? { ...p, deployment: { ...p.deployment!, url: "http://example.com" } }
        : p,
    );
    expect(
      getLiveProjects(bad, "explorer").some(
        (p) => p.projectId === "cybershield",
      ),
    ).toBe(false);
  });

  it("namespaces window ids", () => {
    expect(isLiveWindowId(liveWindowId("halotask"))).toBe(true);
    expect(isLiveWindowId("projects")).toBe(false);
  });

  it("takes the site icon from the project's own host", () => {
    expect(siteIconUrl("https://aquaveda.vercel.app/some/path?x=1")).toBe(
      "https://aquaveda.vercel.app/favicon.ico",
    );
  });
});
