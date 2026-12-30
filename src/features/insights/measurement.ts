import { clientId } from "@/lib/client-id";
import {
  MAX_ACTIVE_MS,
  type Activity,
  type Surface,
} from "@mystify/insights/contract";
import type { ShellWindow } from "@/components/shell/types";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { getProject } from "@/data/registry/store";

export const CONSENT_KEY = "observatory.analytics";
const IDLE_MS = 60_000;
type Location = Pick<Activity, "mode" | "surface" | "projectId">;

export function locationFor(
  mode: ObservatoryMode,
  active: ShellWindow | undefined,
  project: string | null,
  palette: boolean,
): Location {
  let surface: Surface = "desktop";
  let projectId = null;
  if (palette) surface = "palette";
  else if (active?.isOpen && !active.isMinimized && !active.isSuspended) {
    const id = active.id;
    if (id.startsWith("live:") && getProject(id.slice(5))) {
      surface = "live-project";
      projectId = id.slice(5);
    } else if (id === "projects" && project && getProject(project)) {
      surface = "project-detail";
      projectId = project;
    } else {
      switch (id) {
        case "projects":
        case "lab":
        case "certifications":
        case "engine-room":
        case "profile":
        case "discover":
        case "journey":
        case "trash":
        case "contact":
        case "assistant":
        case "terminal":
          surface = id;
          break;
        default:
          surface = "other";
      }
    }
  }
  return { mode, surface, projectId };
}

export function privacyRequested() {
  return (
    navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl === true
  );
}

export const OPT_OUT = "off";

// Older versions erased the key on opt-out. Check before the gateway saves a mode.
export function preserveLegacyPreference() {
  try {
    if (
      localStorage.getItem(CONSENT_KEY) === null &&
      localStorage.getItem("observatory.mode")
    ) {
      writeConsent(false);
    }
  } catch {
    // Blocked storage disables measurement.
  }
}

export function initializeMeasurement() {
  try {
    if (privacyRequested()) return null;
    const raw = localStorage.getItem(CONSENT_KEY);
    if (raw === OPT_OUT) return null;
    if (raw === null || JSON.parse(raw).expires <= Date.now())
      writeConsent(true);
    return readConsent();
  } catch {
    return null;
  }
}

export function readConsent(): string | null {
  try {
    if (privacyRequested()) return null;
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw || raw === OPT_OUT) return null;
    const { id, expires } = JSON.parse(raw);
    if (typeof id === "string" && expires > Date.now()) return id;
  } catch {
    /* Storage blocked or damaged. */
  }
  return null;
}

export function writeConsent(enabled: boolean) {
  if (!enabled) window.localStorage.setItem(CONSENT_KEY, OPT_OUT);
  else if (!privacyRequested()) {
    window.localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({
        id: clientId(),
        expires: Date.now() + 90 * 86_400_000,
      }),
    );
  }
}

// Keep a monotonic clock across renders. Each flush belongs to exactly one surface.
export function createClock(start: number, initiallyFocused: boolean) {
  let since = start;
  let lastInput = start;
  let focused = initiallyFocused;
  return {
    take(now: number) {
      const until = Math.min(now, lastInput + IDLE_MS);
      const elapsed = focused ? Math.max(0, until - since) : 0;
      since = now;
      return Math.min(MAX_ACTIVE_MS, Math.floor(elapsed));
    },
    input(now: number) {
      if (now - lastInput >= IDLE_MS) since = now;
      lastInput = now;
    },
    focus(now: number, value: boolean) {
      focused = value;
      since = now;
      if (value) lastInput = now;
    },
  };
}

export function startMeasurement(visitorId: string, initial: Location | null) {
  const focused = () =>
    document.visibilityState === "visible" && document.hasFocus();
  const clock = createClock(performance.now(), focused());
  let location = initial;
  function flush() {
    const activeMs = clock.take(performance.now());
    if (!activeMs || !location || readConsent() !== visitorId) return;
    const event: Activity = {
      ...location,
      visitorId,
      eventId: clientId(),
      activeMs,
    };
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
      keepalive: true,
      credentials: "same-origin",
      referrerPolicy: "strict-origin",
    }).catch(() => {
      /* Optional measurement never interrupts the portfolio. */
    });
  }
  const activity = () => clock.input(performance.now());
  function changeFocus() {
    flush();
    clock.focus(performance.now(), focused());
  }
  function hide() {
    flush();
    clock.focus(performance.now(), false);
  }
  const interval = window.setInterval(flush, 15_000);
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true, capture: true };
  for (const event of [
    "pointerdown",
    "pointermove",
    "keydown",
    "scroll",
    "touchstart",
  ]) {
    window.addEventListener(event, activity, options);
  }
  window.addEventListener("focus", changeFocus, { signal: controller.signal });
  window.addEventListener("blur", hide, { signal: controller.signal });
  window.addEventListener("pagehide", hide, { signal: controller.signal });
  window.addEventListener("pageshow", changeFocus, {
    signal: controller.signal,
  });
  document.addEventListener("visibilitychange", changeFocus, options);
  return {
    move(next: Location | null) {
      flush();
      location = next;
    },
    stop() {
      controller.abort();
      window.clearInterval(interval);
      flush();
    },
  };
}
