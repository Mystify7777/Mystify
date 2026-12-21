import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getProject, getProjects } from "@/data/registry/store";
import { getCaseStudy } from "@/features/projects/case-studies";
import {
  PROJECT_MEDIA,
  type MediaImage,
  type ProjectMedia,
} from "@/features/projects/project-media";

const PUBLIC = join(process.cwd(), "public");
const MAX_IMAGE_BYTES = 400 * 1024;
const MAX_CLIP_BYTES = 4 * 1024 * 1024;

/** Everything wrong with a media manifest; an empty list means it is sound. */
function problems(
  manifest: Readonly<Partial<Record<string, ProjectMedia>>>,
): string[] {
  const found: string[] = [];
  const file = (id: string, src: string, limit: number) => {
    if (!src.startsWith(`/projects/${id}/`)) {
      found.push(`${id}: ${src} is not under /projects/${id}/`);
    }
    const path = join(PUBLIC, src);
    if (!existsSync(path)) found.push(`${id}: ${src} does not exist`);
    else if (statSync(path).size > limit)
      found.push(`${id}: ${src} is too big`);
  };
  const image = (id: string, media: MediaImage) => {
    file(id, media.src, MAX_IMAGE_BYTES);
    if (media.preview) file(id, media.preview, MAX_IMAGE_BYTES);
    else found.push(`${id}: ${media.src} has no preview`);
    if (!media.caption?.trim())
      found.push(`${id}: ${media.src} has no caption`);
    if (!media.alt.trim()) found.push(`${id}: ${media.src} has no alt text`);
    if (!(media.width > 0 && media.height > 0)) {
      found.push(`${id}: ${media.src} has no size`);
    }
  };

  for (const [id, media] of Object.entries(manifest)) {
    if (!media) continue;
    if (!getProject(id)) found.push(`${id}: not a registry project`);
    if (media.hero) image(id, media.hero);
    for (const screen of media.screens ?? []) image(id, screen);
    const titles = new Set(
      getCaseStudy(id)?.capabilities?.map((point) => point.title),
    );
    if (media.hero?.capability && !titles.has(media.hero.capability)) {
      found.push(`${id}: no capability titled "${media.hero.capability}"`);
    }
    for (const feature of media.features ?? []) {
      image(id, feature);
      if (!titles.has(feature.capability)) {
        found.push(`${id}: no capability titled "${feature.capability}"`);
      }
    }
    if (media.clip) {
      image(id, media.clip.poster);
      if (media.clip.sources.length === 0)
        found.push(`${id}: clip has no files`);
      for (const source of media.clip.sources) {
        file(id, source.src, MAX_CLIP_BYTES);
      }
      if (media.clip.capability && !titles.has(media.clip.capability)) {
        found.push(`${id}: no capability titled "${media.clip.capability}"`);
      }
    }
  }
  return found;
}

describe("project media manifest", () => {
  it("covers every registry entry with a UI, keeping the planned concept pending", () => {
    const missing = getProjects().filter((p) => !PROJECT_MEDIA[p.id]?.hero);
    expect(missing.map((p) => [p.id, p.status])).toEqual([
      ["good-finds", "PLANNED"],
    ]);
  });
  it("lists only files that exist, sized and described, for real projects", () => {
    expect(problems(PROJECT_MEDIA)).toEqual([]);
  });

  it("catches what a hand-edited manifest gets wrong", () => {
    const bad = {
      halotask: {
        hero: {
          src: "/projects/halotask/missing.webp",
          alt: " ",
          width: 0,
          height: 0,
        },
        features: [
          {
            src: "/projects/cybershield/wrong-folder.webp",
            alt: "x",
            width: 1,
            height: 1,
            capability: "A capability that does not exist",
          },
        ],
      },
      "not-a-project": {},
    };
    const found = problems(bad).join("\n");
    expect(found).toContain("missing.webp does not exist");
    expect(found).toContain("has no alt text");
    expect(found).toContain("has no size");
    expect(found).toContain("is not under /projects/halotask/");
    expect(found).toContain('no capability titled "A capability');
    expect(found).toContain("not-a-project: not a registry project");
  });
});
