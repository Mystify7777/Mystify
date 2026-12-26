import { describe, expect, it } from "vitest";
import { getProjects } from "@/data/registry/store";
import { getCaseStudy } from "@/features/projects/case-studies";
import {
  PROJECT_MEDIA,
  type ProjectMedia,
} from "@/features/projects/project-media";
import {
  buildShowcase,
  MAX_FEATURE_BEATS,
} from "@/features/projects/showcase-model";

it("shows the supplied offline queue in both HaloTask showcase views", () => {
  for (const mode of ["recruiter", "explorer"] as const) {
    const id = mode === "recruiter" ? "halotask:proof" : "halotask:feature-1";
    const beat = buildShowcase(getProjects(), mode, PROJECT_MEDIA).find(
      (b) => b.id === id,
    );
    expect(beat && "media" in beat && beat.media?.src).toBe(
      "/projects/halotask/halotask-pro-offline.webp",
    );
  }
});

const FEATURED = ["aquaveda-v2", "halotask", "cybershield", "stocksphere"];
const kinds = (mode: "explorer" | "recruiter") =>
  buildShowcase(getProjects(), mode).map((beat) => beat.kind);
const identities = (mode: "explorer" | "recruiter") =>
  buildShowcase(getProjects(), mode).flatMap((beat) =>
    beat.kind === "identity" ? [beat.projectId] : [],
  );

describe("showcase model", () => {
  it("tells the featured projects in the agreed order, in both modes", () => {
    expect(identities("explorer")).toEqual(FEATURED);
    expect(identities("recruiter")).toEqual(FEATURED);
  });

  it("gives Explorer the long story and Recruiter the short one", () => {
    expect(kinds("explorer")).toContain("feature");
    expect(kinds("explorer")).toContain("history");
    expect(kinds("explorer")).not.toContain("proof");
    expect(kinds("recruiter")).toContain("proof");
    expect(kinds("recruiter")).not.toContain("feature");
    expect(kinds("recruiter")).not.toContain("history");
    expect(buildShowcase(getProjects(), "recruiter").length).toBeLessThan(
      buildShowcase(getProjects(), "explorer").length,
    );
  });

  it("ends on the rest of the work, without repeating a featured project or a version", () => {
    for (const mode of ["explorer", "recruiter"] as const) {
      const beats = buildShowcase(getProjects(), mode);
      const more = beats.at(-1)!;
      expect(more.kind).toBe("more");
      const ids = more.kind === "more" ? more.tiles.map((t) => t.id) : [];
      for (const id of [...FEATURED, "aquaveda-v0", "aquaveda-v1"]) {
        // Explorer folds AquaVeda's versions into its history beat.
        if (mode === "explorer" || !id.startsWith("aquaveda-v")) {
          expect(ids, `${mode} ${id}`).not.toContain(id);
        }
      }
      expect(ids).toContain("devlens");
    }
  });

  it("keeps AquaVeda's versions in order, without flattening them", () => {
    const history = buildShowcase(getProjects(), "explorer").find(
      (beat) => beat.kind === "history",
    );
    expect(history?.kind).toBe("history");
    if (history?.kind !== "history") return;
    expect(history.projectId).toBe("aquaveda-v2");
    expect(history.versions.map((v) => v.id)).toEqual([
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
    ]);
    expect(history.versions.filter((v) => v.isCurrent)).toHaveLength(1);
  });

  it("takes feature beats from the case study's capabilities, capped", () => {
    const halo = buildShowcase(getProjects(), "explorer").filter(
      (beat) => beat.kind === "feature" && beat.projectId === "halotask",
    );
    const capabilities = getCaseStudy("halotask")?.capabilities ?? [];
    expect(halo).toHaveLength(Math.min(capabilities.length, MAX_FEATURE_BEATS));
    expect(
      halo.map((beat) => (beat.kind === "feature" ? beat.title : "")),
    ).toEqual(capabilities.slice(0, MAX_FEATURE_BEATS).map((p) => p.title));
  });

  it("shows no media until some exists, and never another project's", () => {
    for (const beat of buildShowcase(getProjects(), "explorer")) {
      if (beat.kind === "identity" || beat.kind === "feature") {
        expect(beat.media).toBeNull();
      }
    }
    const title = getCaseStudy("halotask")!.capabilities![0].title;
    const image = (src: string) => ({
      src,
      alt: "x",
      width: 1600,
      height: 1000,
    });
    const media: Record<string, ProjectMedia> = {
      halotask: {
        hero: image("/projects/halotask/hero.webp"),
        features: [
          { ...image("/projects/halotask/f1.webp"), capability: title },
        ],
      },
      "aquaveda-v0": { hero: image("/projects/aquaveda-v0/hero.webp") },
    };
    const beats = buildShowcase(getProjects(), "explorer", media);

    const hero = beats.find((b) => b.id === "halotask:identity");
    expect(hero?.kind === "identity" && hero.media?.src).toBe(
      "/projects/halotask/hero.webp",
    );
    const feature = beats.find((b) => b.id === "halotask:feature-1");
    expect(feature?.kind === "feature" && feature.media?.src).toBe(
      "/projects/halotask/f1.webp",
    );
    const second = beats.find((b) => b.id === "halotask:feature-2");
    expect(second?.kind === "feature" && second.media).toBeNull();
    const history = beats.find((b) => b.kind === "history");
    expect(history?.kind === "history" && history.versions[0].media?.src).toBe(
      "/projects/aquaveda-v0/hero.webp",
    );
    expect(history?.kind === "history" && history.versions[1].media).toBeNull();
  });

  it("gives Recruiter's proof beat the screenshot of a capability it shows, in any manifest order", () => {
    const capabilities = getCaseStudy("halotask")!.capabilities!;
    expect(capabilities.length).toBeGreaterThanOrEqual(3);
    const shot = (n: number) => ({
      src: `/projects/halotask/f${n}.webp`,
      alt: "x",
      width: 1600,
      height: 1000,
      capability: capabilities[n].title,
    });
    const proofMedia = (features: ReturnType<typeof shot>[]) => {
      const beat = buildShowcase(getProjects(), "recruiter", {
        halotask: { features },
      }).find((b) => b.id === "halotask:proof");
      return beat?.kind === "proof" ? beat.media?.src : undefined;
    };

    // Listed out of order: the second shown capability's shot is not "first".
    expect(proofMedia([shot(2), shot(1)])).toBe("/projects/halotask/f1.webp");
    // Both shown capabilities have one: the first shown wins.
    expect(proofMedia([shot(1), shot(0)])).toBe("/projects/halotask/f0.webp");
    // Only a capability that is not shown has a screenshot: none is borrowed.
    expect(proofMedia([shot(2)])).toBeUndefined();
    expect(proofMedia([])).toBeUndefined();
  });
});
