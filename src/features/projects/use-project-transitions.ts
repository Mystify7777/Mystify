"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type RefObject,
} from "react";
import { animate } from "framer-motion";
import { TEMPO } from "@/components/motion/motion-presets";
import { boxWithin, unfold, type Box } from "@/components/motion/unfold";
import { motionAllowed } from "@/components/motion/use-motion-allowed";
import type { ObservatoryMode } from "@/lib/observatory-mode";

/** What a project can be opened from, most specific container first. */
const ORIGINS =
  "[data-featured], [data-project-entry], [data-tile], [data-beat]";

interface Origin {
  projectId: string;
  box: Box;
  /** False for a story chapter, which is not where it was on the way back. */
  returnable: boolean;
  /** Where the list was scrolled to, so coming back lands on the same card. */
  scrollTop: number;
}

const viewIn = (region: HTMLElement) =>
  region.querySelector<HTMLElement>(":scope > [data-view-slot]");

/** The controls that switch between versions of one project. */
const VERSION_STOPS =
  '[aria-label="Version lineage"] button, [data-evolution-node] button';

/**
 * A picture of the outgoing version, to fade over the incoming one. It is
 * inert and hidden from assistive technology, so nothing is duplicated.
 */
function ghostOf(view: HTMLElement, scrollTop: number): HTMLElement {
  const ghost = view.cloneNode(true) as HTMLElement;
  ghost.removeAttribute("data-view-slot");
  ghost.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("inert", "");
  ghost.dataset.viewGhost = "";
  Object.assign(ghost.style, {
    position: "absolute",
    insetInline: "0",
    top: `${-scrollTop}px`,
    pointerEvents: "none",
  });
  return ghost;
}

/**
 * Scroll, focus and the card-to-detail unfold for the Projects window. Only
 * Recruiter and Explorer unfold from a card; Engineer just cuts across.
 */
export function useProjectTransitions(
  regionRef: RefObject<HTMLDivElement | null>,
  projectId: string | null,
  mode: ObservatoryMode,
) {
  const origin = useRef<Origin | null>(null);
  const closing = useRef(false);
  const previous = useRef(projectId);
  const ghost = useRef<HTMLElement | null>(null);

  const rememberOrigin = (event: MouseEvent) => {
    const region = regionRef.current;
    if (!region) return;
    if (projectId !== null) {
      const view = viewIn(region);
      if (
        view &&
        motionAllowed() &&
        (event.target as Element).closest(VERSION_STOPS)
      )
        ghost.current = ghostOf(view, region.scrollTop);
      return;
    }
    const card = (event.target as Element).closest<HTMLElement>(ORIGINS);
    if (!card) return;
    const id =
      card.dataset.featured ??
      card.dataset.projectEntry ??
      card.dataset.tile ??
      card.dataset.project;
    if (!id) return;
    origin.current = {
      projectId: id,
      box: boxWithin(card, region),
      scrollTop: region.scrollTop,
      returnable: !card.hasAttribute("data-beat"),
    };
  };

  // Switching views replaces the content, so start at the top (or back where
  // the list was) and move focus into the new view. Skipped on first render so
  // opening the window does not steal focus.
  useLayoutEffect(() => {
    if (previous.current === projectId) return;

    previous.current = projectId;
    const region = regionRef.current;
    if (!region) return;
    const saved = origin.current;
    region.scrollTop =
      projectId === null && saved?.returnable ? saved.scrollTop : 0;
    const view = viewIn(region);
    // The fold back leaves its last frame on the element; drop it.
    if (view) Object.assign(view.style, { clipPath: "", opacity: "" });
    const outgoing = ghost.current;
    ghost.current = null;
    if (outgoing && view) {
      region.appendChild(outgoing);
      const timing = TEMPO[mode];
      void animate(view, { opacity: [0, 1] }, timing);
      void animate(outgoing, { opacity: [1, 0] }, timing).then(() =>
        outgoing.remove(),
      );
    } else if (
      projectId !== null &&
      saved?.projectId === projectId &&
      mode !== "engineer" &&
      motionAllowed()
    ) {
      if (view) void unfold(view, region, saved.box, "open", TEMPO[mode]);
    }
  }, [projectId, mode, regionRef]);

  const seen = useRef(projectId);
  useEffect(() => {
    if (seen.current === projectId) return;
    seen.current = projectId;
    const region = regionRef.current;
    const saved = origin.current;
    if (projectId === null && saved?.returnable && region) {
      const card = Array.from(
        region.querySelectorAll<HTMLElement>(ORIGINS),
      ).find(
        (el) =>
          (el.dataset.featured ??
            el.dataset.projectEntry ??
            el.dataset.tile) === saved.projectId,
      );
      const trigger = card?.matches("button")
        ? card
        : card?.querySelector<HTMLElement>("button");
      if (trigger) {
        trigger.focus({ preventScroll: true });
        return;
      }
    }
    region?.focus({ preventScroll: true });
  }, [projectId, regionRef]);

  /** Folds the detail back towards its card, then leaves. */
  const close = (leave: () => void) => {
    const region = regionRef.current;
    const saved = origin.current;
    const view = region && projectId ? viewIn(region) : null;
    if (
      !region ||
      !view ||
      !saved ||
      saved.projectId !== projectId ||
      !saved.returnable ||
      mode === "engineer" ||
      !motionAllowed()
    ) {
      leave();
      return;
    }
    if (closing.current) return;
    closing.current = true;
    void unfold(view, region, saved.box, "close", TEMPO[mode]).then(() => {
      closing.current = false;
      // The visitor may have gone somewhere else while it was folding.
      if (previous.current === projectId) leave();
    });
  };

  return { rememberOrigin, close };
}
