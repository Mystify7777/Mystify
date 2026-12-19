"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";

/**
 * Lets a floating panel be moved off whatever it is covering. The panel keeps
 * its CSS placement; this only adds an offset from it, so the default spot is
 * still decided in one place. The offset is remembered for the session, so a
 * panel toggled off and on comes back where the visitor left it, and a reload
 * starts fresh. Nothing is written to browser storage.
 */

interface Offset {
  x: number;
  y: number;
}

const ZERO: Offset = { x: 0, y: 0 };
/** Space kept between a panel and the screen edge. */
const MARGIN = 8;
/** The status bar is 2.5rem tall: a panel never goes under it. */
const TOP_LIMIT = 40;
const STEP = 16;
const BIG_STEP = 64;

const remembered = new Map<string, Offset>();
/** For tests, and for a visitor-state reset. */
export const forgetPanelPositions = () => remembered.clear();

export interface GripHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onDoubleClick: () => void;
}

export function useMovablePanel(
  id: string,
  panelRef: RefObject<HTMLElement | null>,
  /** False while the panel is not on screen, so there is nothing to measure. */
  visible = true,
): { style: CSSProperties | undefined; grip: GripHandlers } {
  const [offset, setOffset] = useState<Offset>(
    () => remembered.get(id) ?? ZERO,
  );
  const current = useRef(offset);
  const drag = useRef<{ from: Offset; x: number; y: number } | null>(null);

  const place = useCallback(
    (next: Offset) => {
      const panel = panelRef.current;
      let { x, y } = next;
      if (panel) {
        // Where the panel sits with no offset. The layout position is used, not
        // getBoundingClientRect: under reduced motion every property change
        // transitions for a frame, so a bounding box still shows the old
        // transform just after a move.
        const left = panel.offsetLeft;
        const right = left + panel.offsetWidth;
        const top = panel.offsetTop;
        const bottom = top + panel.offsetHeight;
        const minX = MARGIN - left;
        const maxX = window.innerWidth - MARGIN - right;
        const minY = TOP_LIMIT - top;
        const maxY = window.innerHeight - MARGIN - bottom;
        // A panel larger than the screen stays pinned to its top-left.
        x = Math.min(Math.max(x, minX), Math.max(minX, maxX));
        y = Math.min(Math.max(y, minY), Math.max(minY, maxY));
      }
      const placed = { x, y };
      current.current = placed;
      if (placed.x === 0 && placed.y === 0) remembered.delete(id);
      else remembered.set(id, placed);
      setOffset(placed);
    },
    [id, panelRef],
  );

  // A smaller window must not strand a panel off screen, whether it shrank
  // while the panel was showing or while it was away.
  useEffect(() => {
    if (!visible) return;
    const fit = () => {
      if (current.current.x || current.current.y) place(current.current);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [place, visible]);

  const grip: GripHandlers = {
    onPointerDown: (event) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = {
        from: current.current,
        x: event.clientX,
        y: event.clientY,
      };
    },
    onPointerMove: (event) => {
      const start = drag.current;
      if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) {
        return;
      }
      place({
        x: start.from.x + event.clientX - start.x,
        y: start.from.y + event.clientY - start.y,
      });
    },
    onKeyDown: (event) => {
      const step = event.shiftKey ? BIG_STEP : STEP;
      const move: Record<string, Offset> = {
        ArrowLeft: { x: -step, y: 0 },
        ArrowRight: { x: step, y: 0 },
        ArrowUp: { x: 0, y: -step },
        ArrowDown: { x: 0, y: step },
      };
      if (event.key === "Home") place(ZERO);
      else if (move[event.key]) {
        place({
          x: current.current.x + move[event.key].x,
          y: current.current.y + move[event.key].y,
        });
      } else return;
      event.preventDefault();
    },
    onDoubleClick: () => place(ZERO),
  };

  return {
    style:
      offset.x || offset.y
        ? { transform: `translate(${offset.x}px, ${offset.y}px)` }
        : undefined,
    grip,
  };
}

/** The handle: drag it, or focus it and use the arrow keys. Home puts it back. */
export function MoveGrip({
  label,
  grip,
}: {
  label: string;
  grip: GripHandlers;
}) {
  return (
    <button
      type="button"
      aria-label={`Move the ${label} panel`}
      title="Drag to move. Arrow keys move it, Shift for bigger steps, Home resets."
      className="h-7 w-7 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 shrink-0 cursor-grab touch-none select-none rounded text-observatory-muted hover:bg-white/10 hover:text-observatory-ink focus-visible:outline focus-visible:outline-1 active:cursor-grabbing"
      {...grip}
    >
      <span aria-hidden="true">⠿</span>
    </button>
  );
}
