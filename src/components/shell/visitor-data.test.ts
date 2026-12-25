// @vitest-environment jsdom
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BACKGROUND_STORAGE_KEY,
  setBackground,
  useChosenBackground,
} from "@/components/shell/background-choice";
import { useChaos } from "@/components/shell/chaos";
import { BACKGROUNDS } from "@/components/shell/context-menu-model";
import {
  COMMAND_RECENTS_KEY,
  loadRecents,
  recordRecent,
  resetRecentsMemory,
} from "@/components/shell/command-recents";
import { useSessionLog } from "@/components/shell/session-log";
import {
  KEPT_STORAGE_KEYS,
  VISITOR_STORAGE_KEYS,
  clearVisitorStorage,
  describeVisitorData,
  resetVisitorMemory,
} from "@/components/shell/visitor-data";
import { loadDockOrder, saveDockOrder } from "@/components/shell/dock-order";
import { currentVisit } from "@/features/entities/visit-count";
import {
  ENGINEER_INTRO_SEEN_KEY,
  EXPLORER_INTRO_SEEN_KEY,
  INTRO_SEEN_KEY,
  RECRUITER_INTRO_SEEN_KEY,
  hasSeenIntro,
} from "@/features/observatory-boot/boot-state";
import { readQuickAccess } from "@/features/recruiter/quick-access";
import { useObservatoryStore } from "@/state/use-observatory-store";

const PREFIXES = ["observatory.", "mystify-observatory:"];

beforeEach(() => {
  resetRecentsMemory();
  window.localStorage.clear();
  window.sessionStorage.clear();
});
afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  act(() => {
    useObservatoryStore.setState({
      mode: null,
      windows: [],
      notifications: [],
      activeWindowId: null,
      nextZIndex: 1,
    });
    useSessionLog.getState().clear();
    useChaos.setState({ off: [], panelOpen: false });
  });
});

/** A visitor who has used the site: every owned key holds something. */
function seedVisitor() {
  for (const { key, area } of VISITOR_STORAGE_KEYS) {
    (area === "local" ? window.localStorage : window.sessionStorage).setItem(
      key,
      key === COMMAND_RECENTS_KEY
        ? '{"recruiter":[{"id":"projects.open","at":1}]}'
        : key === BACKGROUND_STORAGE_KEY
          ? JSON.stringify({ recruiter: BACKGROUNDS.recruiter[0] })
          : key.includes("quickAccess")
            ? '{"dismissed":true}'
            : "1",
    );
  }
}

describe("the registry of visitor-owned keys", () => {
  it("lists each key once, inside the Observatory's own namespace", () => {
    const keys = VISITOR_STORAGE_KEYS.map((entry) => entry.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) {
      expect(
        PREFIXES.some((prefix) => key.startsWith(prefix)),
        key,
      ).toBe(true);
    }
  });

  it("covers the state this audit found, by name", () => {
    const keys = VISITOR_STORAGE_KEYS.map((entry) => entry.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "observatory.analytics",
        "observatory.mode",
        "observatory.motion",
        "observatory.quickAccess",
        "observatory.dockOrder",
        "observatory.commandRecents",
        "observatory.background",
        INTRO_SEEN_KEY,
        RECRUITER_INTRO_SEEN_KEY,
        EXPLORER_INTRO_SEEN_KEY,
        ENGINEER_INTRO_SEEN_KEY,
        "mystify-observatory:visits",
        "mystify-observatory:visit-counted",
      ]),
    );
  });

  it("tells the visitor what will be forgotten from the same list that is cleared, once each", () => {
    const listed = VISITOR_STORAGE_KEYS.filter((e) => e.listed !== false).map(
      (e) => e.remembers,
    );
    expect(describeVisitorData()).toEqual([...new Set(listed)]);
    // Grouped, not one line per intro flag, and no internal bookkeeping.
    expect(describeVisitorData()).toHaveLength(10);
    expect(describeVisitorData()).toContain(
      "your random browser ID (an analytics opt-out stays in place)",
    );
    expect(describeVisitorData().join(" ")).not.toMatch(/this tab/i);
    for (const text of describeVisitorData())
      expect(text.length).toBeGreaterThan(8);
  });

  // The guard that keeps the list honest. Add a key and forget to list it, and
  // this fails, so state added later (for example Index discovery progress)
  // cannot quietly survive a reset.
  it("accounts for every Observatory-style storage key in the source", () => {
    const root = join(process.cwd(), "src");
    const found = new Map<string, string>();
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
          walk(path);
          continue;
        }
        if (!/\.(ts|tsx)$/.test(name) || /\.test\./.test(name)) continue;
        if (name === "visitor-data.ts") continue;
        const source = readFileSync(path, "utf8");
        for (const match of source.matchAll(
          /["'`](observatory\.[A-Za-z][A-Za-z0-9]*|mystify-observatory:[a-z][a-z0-9-]*)["'`]/g,
        )) {
          found.set(match[1], relative(root, path));
        }
      }
    };
    walk(root);

    const accounted = new Set([
      ...VISITOR_STORAGE_KEYS.map((entry) => entry.key),
      ...KEPT_STORAGE_KEYS.map((entry) => entry.key),
    ]);
    const unaccounted = [...found].filter(([key]) => !accounted.has(key));
    expect(
      unaccounted,
      `Not in visitor-data.ts (reset it, or keep it with a reason): ${unaccounted.map(([k, f]) => `${k} (${f})`).join(", ")}`,
    ).toEqual([]);
    // And the scan really did see the keys, so an empty result means something.
    expect(found.size).toBeGreaterThanOrEqual(9);
  });

  it("gives a reason for every key it deliberately keeps", () => {
    for (const entry of KEPT_STORAGE_KEYS)
      expect(entry.reason.length).toBeGreaterThan(8);
  });
});

describe("clearVisitorStorage", () => {
  it("keeps an explicit analytics opt-out when resetting the shell", () => {
    localStorage.setItem("observatory.analytics", "off");
    clearVisitorStorage();
    expect(localStorage.getItem("observatory.analytics")).toBe("off");
    localStorage.removeItem("observatory.analytics");
  });
  it("removes every owned key from local and session storage", () => {
    seedVisitor();

    const report = clearVisitorStorage();

    for (const { key, area } of VISITOR_STORAGE_KEYS) {
      const storage =
        area === "local" ? window.localStorage : window.sessionStorage;
      expect(storage.getItem(key), key).toBeNull();
    }
    expect(report.failed).toEqual([]);
    expect(report.cleared).toHaveLength(VISITOR_STORAGE_KEYS.length);
  });

  it("leaves everything else on the origin alone, including look-alike keys", () => {
    seedVisitor();
    window.localStorage.setItem("some-other-site-pref", "keep");
    window.localStorage.setItem("observatory.notListed", "keep"); // no prefix sweep
    window.localStorage.setItem("mystify-observatory:notListed", "keep");
    window.sessionStorage.setItem("unrelated-session", "keep");

    clearVisitorStorage();

    expect(window.localStorage.getItem("some-other-site-pref")).toBe("keep");
    expect(window.localStorage.getItem("observatory.notListed")).toBe("keep");
    expect(window.localStorage.getItem("mystify-observatory:notListed")).toBe(
      "keep",
    );
    expect(window.sessionStorage.getItem("unrelated-session")).toBe("keep");
  });

  it("is best effort: a blocked storage area is reported and does not stop the rest", () => {
    seedVisitor();
    const blocked = {
      removeItem() {
        throw new Error("blocked");
      },
    };

    const report = clearVisitorStorage({
      local: blocked,
      session: window.sessionStorage,
    });

    const localKeys = VISITOR_STORAGE_KEYS.filter(
      (e) => e.area === "local",
    ).map((e) => e.key);
    expect(report.failed).toEqual(localKeys);
    expect(
      window.sessionStorage.getItem("mystify-observatory:visit-counted"),
    ).toBeNull();
  });

  it("reports every key as failed when storage is unavailable, without throwing", () => {
    const report = clearVisitorStorage({
      local: undefined,
      session: undefined,
    });
    expect(report.cleared).toEqual([]);
    expect(report.failed).toHaveLength(VISITOR_STORAGE_KEYS.length);
  });

  it("can be run twice with nothing to clear", () => {
    expect(() => {
      clearVisitorStorage();
      clearVisitorStorage();
    }).not.toThrow();
  });
});

describe("resetVisitorMemory", () => {
  it("returns the in-memory stores to a new visitor's state, but keeps registered commands", () => {
    act(() => {
      const store = useObservatoryStore.getState();
      store.registerCommand({
        id: "kept.command",
        label: "Kept",
        execute: () => {},
      });
      store.setMode("engineer");
      store.openWindow({
        id: "projects",
        title: "Projects",
        appId: "projects",
      });
      store.addNotification({
        id: "n1",
        message: "hello",
        createdAt: Date.now(),
      });
      useSessionLog.getState().record("did something");
      useChaos.getState().toggle("dock");
      useChaos.getState().openPanel();
    });

    act(() => resetVisitorMemory());

    const state = useObservatoryStore.getState();
    expect(state.mode).toBeNull();
    expect(state.windows).toEqual([]);
    expect(state.notifications).toEqual([]);
    expect(state.activeWindowId).toBeNull();
    expect(state.nextZIndex).toBe(1);
    expect(state.commands.map((c) => c.id)).toContain("kept.command");
    expect(useSessionLog.getState().entries).toEqual([]);
    expect(useChaos.getState().off).toEqual([]);
    expect(useChaos.getState().panelOpen).toBe(false);
  });

  it("forgets command history, including the copy kept in memory when storage refuses writes", () => {
    // Storage blocked: the only copy of the history is the one in memory.
    const refuse = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    recordRecent("recruiter", "projects.open", 1);
    refuse.mockRestore();
    expect(window.localStorage.getItem(COMMAND_RECENTS_KEY)).toBeNull();
    expect(loadRecents("recruiter").map((e) => e.id)).toEqual([
      "projects.open",
    ]);

    act(() => resetVisitorMemory());

    // read() falls back to memory when the key is absent, so this is the
    // case a storage clear alone would miss.
    expect(loadRecents("recruiter")).toEqual([]);
  });

  it("forgets a chosen background, and tells a screen that is showing it", () => {
    const url = BACKGROUNDS.recruiter[0];
    // Session storage blocked: the choice lives only in memory.
    const refuse = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    const { result } = renderHook(() => useChosenBackground("recruiter"));
    act(() => setBackground("recruiter", url));
    refuse.mockRestore();
    expect(result.current).toBe(url);

    act(() => resetVisitorMemory());

    // Back to the default without a reload, because subscribers were told.
    expect(result.current).toBeNull();
  });

  it("forgets the dock order a storage scan cannot see: Explorer's lives only in module memory", () => {
    saveDockOrder("explorer", ["projects", "profile"]);
    expect(loadDockOrder("explorer")).toEqual(["projects", "profile"]);

    act(() => resetVisitorMemory());

    expect(loadDockOrder("explorer")).toBeNull();
  });

  it("forgets Engineer's order too: the stored copy with the keys, the fallback copy with memory", () => {
    saveDockOrder("engineer", ["lab", "projects"]);
    expect(loadDockOrder("engineer")).toEqual(["lab", "projects"]);

    act(() => resetVisitorMemory());
    clearVisitorStorage();

    expect(window.localStorage.getItem("observatory.dockOrder")).toBeNull();
    expect(loadDockOrder("engineer")).toBeNull();
  });
});

describe("a first visit after the reset", () => {
  it("finds no chosen background: the stored choice is cleared and screens show their default", () => {
    window.sessionStorage.setItem(
      BACKGROUND_STORAGE_KEY,
      JSON.stringify({ recruiter: BACKGROUNDS.recruiter[0] }),
    );
    const { result } = renderHook(() => useChosenBackground("recruiter"));
    expect(result.current).toBe(BACKGROUNDS.recruiter[0]);

    act(() => resetVisitorMemory());
    clearVisitorStorage();

    expect(window.sessionStorage.getItem(BACKGROUND_STORAGE_KEY)).toBeNull();
    // Re-read, as a fresh page would.
    const fresh = renderHook(() => useChosenBackground("recruiter"));
    expect(fresh.result.current).toBeNull();
  });

  it("finds an empty command history: cleared from storage, nothing left in memory", () => {
    recordRecent("recruiter", "projects.open", 1);
    recordRecent("engineer", "shell.open-palette", 2);
    expect(window.localStorage.getItem(COMMAND_RECENTS_KEY)).not.toBeNull();

    act(() => resetVisitorMemory());
    clearVisitorStorage();

    expect(window.localStorage.getItem(COMMAND_RECENTS_KEY)).toBeNull();
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      expect(loadRecents(mode), mode).toEqual([]);
    }
  });

  it("finds nothing remembered: no mode, every intro due, Quick Access open, visit 1", () => {
    seedVisitor();
    act(() => useObservatoryStore.getState().setMode("recruiter"));
    expect(window.localStorage.getItem("observatory.mode")).toBe("recruiter");

    act(() => resetVisitorMemory());
    clearVisitorStorage();

    // What a reload would now read from storage:
    act(() => useObservatoryStore.getState().hydrateMode());
    expect(useObservatoryStore.getState().mode).toBeNull();
    for (const key of [
      INTRO_SEEN_KEY,
      RECRUITER_INTRO_SEEN_KEY,
      EXPLORER_INTRO_SEEN_KEY,
      ENGINEER_INTRO_SEEN_KEY,
    ]) {
      expect(hasSeenIntro(key), key).toBe(false);
    }
    expect(readQuickAccess()).toEqual({ dismissed: false });
    expect(window.localStorage.getItem("observatory.motion")).toBeNull();
    expect(currentVisit()).toBe(1);
  });

  it("counts the next visit as the first, not as visit N+1", () => {
    window.localStorage.setItem("mystify-observatory:visits", "7");
    window.sessionStorage.setItem("mystify-observatory:visit-counted", "1");
    expect(currentVisit()).toBe(7);

    clearVisitorStorage();

    expect(currentVisit()).toBe(1);
  });
});
