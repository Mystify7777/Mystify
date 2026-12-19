import type { RegistryId } from "@/data/registry/types";

/**
 * The screenshots and clips the Projects Showcase shows, keyed by registry
 * project ID. Files live in `public/projects/<project-id>/`; the capture guide
 * is `public/projects/README.md`.
 *
 * Nothing here is required. A project, a beat or a clip with no entry shows a
 * clearly labelled "pending" frame, and the page works without any media.
 * Add an entry only once the file exists (a test checks that it does).
 *
 * Rules:
 * - Real product screens only: no stock imagery, mock-ups or generated art.
 * - A version's screenshot belongs to that version: `aquaveda-v0` shows v0.
 * - A feature screenshot names the case-study capability it supports, by the
 *   capability's exact title, so the caption and the claim stay together.
 */
export interface MediaImage {
  /** Path under /public, e.g. "/projects/halotask/hero.webp". */
  src: string;
  /** What the screen shows, for someone who cannot see it. */
  alt: string;
  /** What to notice. Optional; shown under the frame. */
  caption?: string;
  width: number;
  height: number;
  /** When it was captured (YYYY-MM-DD), so a stale one can be spotted. */
  capturedOn?: string;
}

export interface MediaClip {
  /** The same footage in more than one format, best first. */
  sources: { src: string; type: "video/mp4" | "video/webm" }[];
  /** Shown before play, to reduced-motion and data-saver visitors, always. */
  poster: MediaImage;
  /** The capability this clip demonstrates, by exact title. */
  capability?: string;
}

export interface ProjectMedia {
  /** The main screen. */
  hero?: MediaImage;
  /** One per capability it supports, in any order. */
  features?: (MediaImage & { capability: string })[];
  clip?: MediaClip;
}

// Empty until the real captures arrive.
export const PROJECT_MEDIA: Readonly<
  Partial<Record<RegistryId, ProjectMedia>>
> = {};

export const getProjectMedia = (
  id: RegistryId,
  media: Readonly<Partial<Record<RegistryId, ProjectMedia>>> = PROJECT_MEDIA,
): ProjectMedia | undefined => media[id];
