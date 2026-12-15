import { useEffect, useRef, type RefObject } from "react";

const HOLD_MS = 300;
const MOUSE_SLOP = 8;
const TOUCH_SLOP = 10;
const SETTLE_MS = 180;

interface Slot {
  id: string;
  el: HTMLElement;
  left: number;
  width: number;
}

interface Drag {
  id: string;
  pointerId: number;
  startX: number;
  from: number;
  to: number;
  slots: Slot[];
  gap: number;
  active: boolean;
  /** How far the dragged item lifts, in px. */
  lift: number;
  pointerType: string;
  timer?: ReturnType<typeof setTimeout>;
}

const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Pointer reordering for the dock. Mouse: press and move. Touch and pen:
 * press and hold for 300 ms, then drag. The dragged item lifts, its
 * neighbours slide out of the way, and on release it settles into its slot
 * before `onMove` is called. All movement is done with transforms on the
 * existing buttons; React only sees the final order.
 *
 * Buttons take part when they carry `data-reorder="<id>"`.
 */
export function useDockReorder({
  navRef,
  enabled,
  onMove,
  onGrab,
}: {
  navRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  /** Called once, after the drop has settled. */
  onMove: (id: string, toIndex: number) => void;
  /** Called when a drag starts, so the dock can hide its tooltip. */
  onGrab: () => void;
}) {
  const drag = useRef<Drag | null>(null);
  const settling = useRef(false);
  const suppressClick = useRef(false);
  const latest = useRef({ onMove, onGrab });
  latest.current = { onMove, onGrab };

  const slotsOf = (): Slot[] =>
    Array.from(
      navRef.current?.querySelectorAll<HTMLElement>("[data-reorder]") ?? [],
    ).map((el) => {
      const rect = el.getBoundingClientRect();
      return {
        id: el.dataset.reorder ?? "",
        el,
        left: rect.left,
        width: rect.width,
      };
    });

  const clear = (state: Drag) => {
    clearTimeout(state.timer);
    for (const slot of state.slots) {
      slot.el.style.transform = "";
      slot.el.style.transition = "";
      slot.el.style.zIndex = "";
      slot.el.style.filter = "";
      slot.el.removeAttribute("data-dragging");
    }
    if (navRef.current) navRef.current.style.overflow = "";
    drag.current = null;
  };

  const activate = (state: Drag) => {
    const el = state.slots[state.from]?.el;
    if (!el) return;
    state.active = true;
    suppressClick.current = true;
    latest.current.onGrab();
    try {
      el.setPointerCapture(state.pointerId);
    } catch {
      // The pointer may already be gone; the drop handler still cleans up.
    }
    // The dock clips what rises above it, unless it is not scrolling.
    const nav = navRef.current;
    if (nav && nav.scrollWidth <= nav.clientWidth + 1) {
      nav.style.overflow = "visible";
    } else {
      state.lift = 3;
    }
    el.dataset.dragging = "true";
    el.style.zIndex = "2";
    el.style.transition = "none";
  };

  // Where the dragged item should land for a given pointer position, and the
  // transforms that make room for it.
  const track = (state: Drag, clientX: number) => {
    const dx = clientX - state.startX;
    const dragged = state.slots[state.from];
    if (!dragged) return;
    const centre = dragged.left + dragged.width / 2 + dx;
    let to = 0;
    state.slots.forEach((slot, index) => {
      if (index !== state.from && slot.left + slot.width / 2 < centre) to += 1;
    });
    state.to = to;

    const shift = dragged.width + state.gap;
    state.slots.forEach((slot, index) => {
      if (index === state.from) return;
      const movesLeft =
        state.from < state.to && index > state.from && index <= to;
      const movesRight =
        state.from > state.to && index >= to && index < state.from;
      slot.el.style.transition = reducedMotion()
        ? "none"
        : `transform ${SETTLE_MS}ms ease-out`;
      slot.el.style.transform = movesLeft
        ? `translateX(${-shift}px)`
        : movesRight
          ? `translateX(${shift}px)`
          : "";
    });
    dragged.el.style.transform = `translate(${dx}px, ${reducedMotion() ? 0 : -state.lift}px) scale(1.06)`;
    dragged.el.style.filter = "drop-shadow(0 6px 10px rgba(0,0,0,0.6))";
  };

  const drop = (state: Drag, commit: boolean) => {
    const dragged = state.slots[state.from];
    if (!state.active || !dragged) return clear(state);
    settling.current = true;
    // Distance from the item's own slot to the slot it is dropping into.
    let target = 0;
    if (commit && state.to > state.from) {
      for (let i = state.from + 1; i <= state.to; i += 1)
        target += (state.slots[i]?.width ?? 0) + state.gap;
    } else if (commit && state.to < state.from) {
      for (let i = state.to; i < state.from; i += 1)
        target -= (state.slots[i]?.width ?? 0) + state.gap;
    }
    if (!commit) {
      for (const slot of state.slots) {
        slot.el.style.transition = reducedMotion()
          ? "none"
          : `transform ${SETTLE_MS}ms ease-out`;
        slot.el.style.transform = "";
      }
    }
    dragged.el.style.transition = reducedMotion()
      ? "none"
      : `transform ${SETTLE_MS}ms cubic-bezier(0.34, 1.56, 0.64, 1)`;
    dragged.el.style.transform = `translateX(${target}px)`;
    dragged.el.style.filter = "";
    const finish = () => {
      const { id, from, to } = state;
      clear(state);
      settling.current = false;
      if (commit && from !== to) latest.current.onMove(id, to);
    };
    if (reducedMotion()) finish();
    else state.timer = setTimeout(finish, SETTLE_MS);
    setTimeout(() => {
      suppressClick.current = false;
    }, 50);
  };

  const onPointerDown = (event: React.PointerEvent) => {
    if (!enabled || settling.current || drag.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const el = (event.target as Element).closest<HTMLElement>("[data-reorder]");
    if (!el) return;
    const slots = slotsOf();
    const from = slots.findIndex((slot) => slot.el === el);
    if (from < 0) return;
    const first = slots[0];
    const second = slots[1];
    const state: Drag = {
      id: el.dataset.reorder ?? "",
      pointerId: event.pointerId,
      startX: event.clientX,
      from,
      to: from,
      slots,
      gap:
        first && second
          ? Math.max(0, second.left - (first.left + first.width))
          : 4,
      active: false,
      lift: 8,
      pointerType: event.pointerType,
    };
    drag.current = state;
    if (event.pointerType !== "mouse") {
      state.timer = setTimeout(() => activate(state), HOLD_MS);
    }
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const state = drag.current;
    if (!state || event.pointerId !== state.pointerId || settling.current)
      return;
    if (!state.active) {
      const moved = Math.abs(event.clientX - state.startX);
      if (state.pointerType === "mouse") {
        if (moved > MOUSE_SLOP) activate(state);
      } else if (moved > TOUCH_SLOP) {
        // Moved before the hold finished: the visitor is scrolling the dock.
        clear(state);
      }
      if (!state.active) return;
    }
    track(state, event.clientX);
  };

  const onPointerUp = (event: React.PointerEvent) => {
    const state = drag.current;
    if (!state || event.pointerId !== state.pointerId || settling.current)
      return;
    if (state.active) drop(state, true);
    else clear(state);
  };

  const onPointerCancel = () => {
    const state = drag.current;
    if (!state || settling.current) return;
    if (state.active) drop(state, false);
    else clear(state);
  };

  // Escape cancels a drag in progress.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const state = drag.current;
      if (event.key === "Escape" && state?.active && !settling.current)
        drop(state, false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Once a touch drag has started, stop the dock scrolling under the finger.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const block = (event: TouchEvent) => {
      if (drag.current?.active) event.preventDefault();
    };
    nav.addEventListener("touchmove", block, { passive: false });
    return () => nav.removeEventListener("touchmove", block);
  }, [navRef]);

  useEffect(
    () => () => {
      if (drag.current) clear(drag.current);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return {
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel },
    /** A drag just ended on this click; it must not open the app. */
    shouldSuppressClick: () => suppressClick.current,
    isDragging: () => Boolean(drag.current?.active),
  };
}
