"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useSessionLog } from "@/components/shell/session-log";
import { effectiveMode } from "@/components/shell/apps/registry";
import { useObservatoryStore } from "@/state/use-observatory-store";
import { EntityRuntime } from "./runtime";
import type { EntityDefinition, EntitySignal, EntitySnapshot } from "./types";
import { currentVisit } from "./visit-count";

const IDLE: EntitySnapshot = {
  active: null,
  intervention: null,
  lingering: null,
  appearances: 0,
};

/**
 * Binds one EntityRuntime to the shell: mode from the session store, status
 * messages through the shared session log (the status strip already shows its
 * latest line), timers for departures and fades, cleanup on unmount.
 * `definitions` must have a stable identity (a module-level constant): a new
 * array tears the runtime down and resets its caps and history.
 * Mount once, from the shell. Entity implementations receive `report` and the
 * snapshot; they never create a runtime of their own.
 */
export function useEntityRuntime(definitions: readonly EntityDefinition[]) {
  const mode = useObservatoryStore((state) => state.mode);
  const resolved = effectiveMode(mode);
  const runtimeRef = useRef<EntityRuntime | null>(null);
  const versionRef = useRef(0);
  const listenersRef = useRef(new Set<() => void>());
  const snapshotRef = useRef<EntitySnapshot>(IDLE);

  useEffect(() => {
    const runtime = new EntityRuntime({
      definitions,
      mode: resolved,
      visit: currentVisit(),
      announce: (text) => useSessionLog.getState().record(text),
    });
    runtimeRef.current = runtime;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const publish = () => {
      snapshotRef.current = runtime.snapshot();
      versionRef.current += 1;
      listenersRef.current.forEach((listener) => listener());
      if (timer) clearTimeout(timer);
      const next = runtime.nextDeadline();
      if (next !== null) {
        timer = setTimeout(
          () => {
            runtime.advance(Date.now());
            publish();
          },
          Math.max(0, next - Date.now()),
        );
      }
    };
    const stop = runtime.subscribe(publish);
    return () => {
      stop();
      if (timer) clearTimeout(timer);
      runtime.dispose(Date.now());
      runtimeRef.current = null;
      snapshotRef.current = IDLE;
    };
    // Mode changes go through setMode below, not a new runtime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [definitions]);

  useEffect(() => {
    runtimeRef.current?.setMode(resolved, Date.now());
  }, [resolved]);

  const snapshot = useSyncExternalStore(
    (listener) => {
      listenersRef.current.add(listener);
      return () => listenersRef.current.delete(listener);
    },
    () => snapshotRef.current,
    () => IDLE,
  );

  return useMemo(
    () => ({
      snapshot,
      report: (type: string, detail?: EntitySignal["detail"]) =>
        runtimeRef.current?.report({ type, at: Date.now(), detail }),
      sevenClick: () => runtimeRef.current?.sevenClick(Date.now()),
    }),
    [snapshot],
  );
}
