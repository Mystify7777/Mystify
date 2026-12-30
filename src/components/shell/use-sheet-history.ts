import { useEffect, useRef } from "react";

// Return to the underlying destination before an action pushes another route.
export function useSheetHistory(
  kind: string,
  active: boolean,
  dismiss: () => void,
  reopen?: () => void,
) {
  const token = useRef<string | null>(null);
  const pending = useRef<(() => void) | null>(null);
  const owns = () =>
    !!token.current && history.state?.observatorySheet?.token === token.current;

  useEffect(() => {
    if (!active || !window.matchMedia || owns()) return;
    token.current =
      crypto.randomUUID?.() ??
      crypto.getRandomValues(new Uint32Array(4)).join("-");
    history.pushState(
      { ...history.state, observatorySheet: { token: token.current, kind } },
      "",
    );
  }, [active, kind]);

  const latest = useRef({ active, dismiss, reopen });
  useEffect(() => {
    latest.current = { active, dismiss, reopen };
  }, [active, dismiss, reopen]);

  useEffect(() => {
    // Handle the traversal before the router re-renders and replaces listeners.
    function pop() {
      const { active, dismiss, reopen } = latest.current;
      if (owns()) {
        if (!active) reopen?.();
        return;
      }
      if (!active) return;
      dismiss();
      const action = pending.current;
      pending.current = null;
      if (action) queueMicrotask(action);
    }
    window.addEventListener("popstate", pop, true);
    return () => window.removeEventListener("popstate", pop, true);
  }, []);

  useEffect(
    () => () => {
      if (active && owns()) history.back();
    },
    [active],
  );

  return (action?: () => void) => {
    if (active && owns()) {
      if (pending.current) return;
      pending.current = action ?? (() => {});
      history.back();
    } else {
      dismiss();
      action?.();
    }
  };
}
