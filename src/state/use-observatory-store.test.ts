import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

const storage = new Map<string, string>();
const localStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
};

describe("observatory mode state", () => {
  beforeEach(() => {
    storage.clear();
    vi.stubGlobal("window", { localStorage });
    useObservatoryStore.setState({ mode: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts without assuming a visitor mode", () => {
    expect(useObservatoryStore.getState().mode).toBeNull();
  });

  it.each<ObservatoryMode>(["recruiter", "explorer", "engineer"])(
    "selects %s as the single active mode",
    (mode) => {
      useObservatoryStore.getState().setMode(mode);
      expect(useObservatoryStore.getState().mode).toBe(mode);
    },
  );

  it("persists a selected mode in localStorage", () => {
    useObservatoryStore.getState().setMode("explorer");

    expect(storage.get("observatory.mode")).toBe("explorer");
  });

  it("clears the persisted mode when the active mode is cleared", () => {
    useObservatoryStore.getState().setMode("engineer");
    useObservatoryStore.getState().clearMode();

    expect(storage.has("observatory.mode")).toBe(false);
    expect(useObservatoryStore.getState().mode).toBeNull();
  });

  it("restores a valid stored mode during client hydration", () => {
    storage.set("observatory.mode", "recruiter");

    useObservatoryStore.getState().hydrateMode();

    expect(useObservatoryStore.getState().mode).toBe("recruiter");
  });

  it("ignores an invalid stored mode during client hydration", () => {
    storage.set("observatory.mode", "unknown");

    useObservatoryStore.getState().hydrateMode();

    expect(useObservatoryStore.getState().mode).toBeNull();
  });

  it("clears the active mode without affecting shell state", () => {
    const store = useObservatoryStore.getState();
    store.setMode("engineer");
    store.clearMode();

    expect(useObservatoryStore.getState().mode).toBeNull();
    expect(useObservatoryStore.getState().windows).toEqual([]);
    expect(useObservatoryStore.getState().commands).toEqual([]);
  });

  it.each<ObservatoryMode>(["recruiter", "explorer", "engineer"])(
    "restores %s in a freshly loaded store",
    async (mode) => {
      useObservatoryStore.getState().setMode(mode);

      // A reload or new browser session re-evaluates the module.
      vi.resetModules();
      const fresh = await import("@/state/use-observatory-store");

      // Nothing is read before mount, so server and client markup agree.
      expect(fresh.useObservatoryStore.getState().mode).toBeNull();
      fresh.useObservatoryStore.getState().hydrateMode();
      expect(fresh.useObservatoryStore.getState().mode).toBe(mode);
    },
  );

  it("stays on mode selection after a reset and reload", async () => {
    useObservatoryStore.getState().setMode("explorer");
    useObservatoryStore.getState().clearMode();

    vi.resetModules();
    const fresh = await import("@/state/use-observatory-store");
    fresh.useObservatoryStore.getState().hydrateMode();

    expect(fresh.useObservatoryStore.getState().mode).toBeNull();
  });

  it.each(["", "Recruiter", " engineer", "null", '"explorer"'])(
    "falls back to mode selection for the stored value %j",
    (value) => {
      storage.set("observatory.mode", value);

      useObservatoryStore.getState().hydrateMode();

      expect(useObservatoryStore.getState().mode).toBeNull();
    },
  );

  it("keeps working when storage operations throw", () => {
    const fail = () => {
      throw new Error("storage unavailable");
    };
    vi.stubGlobal("window", {
      localStorage: { getItem: fail, setItem: fail, removeItem: fail },
    });
    const store = useObservatoryStore.getState();

    expect(() => store.hydrateMode()).not.toThrow();
    expect(useObservatoryStore.getState().mode).toBeNull();
    store.setMode("recruiter");
    expect(useObservatoryStore.getState().mode).toBe("recruiter");
    store.clearMode();
    expect(useObservatoryStore.getState().mode).toBeNull();
  });

  it("keeps working when accessing localStorage itself throws", () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new Error("SecurityError");
      },
    });
    const store = useObservatoryStore.getState();

    expect(() => store.hydrateMode()).not.toThrow();
    store.setMode("engineer");
    expect(useObservatoryStore.getState().mode).toBe("engineer");
    store.clearMode();
    expect(useObservatoryStore.getState().mode).toBeNull();
  });

  it("does not touch storage during server rendering", () => {
    storage.set("observatory.mode", "recruiter");
    vi.stubGlobal("window", undefined);

    useObservatoryStore.getState().hydrateMode();

    expect(useObservatoryStore.getState().mode).toBeNull();
  });
});

describe("window focus order", () => {
  const win = (id: string) => ({ id, title: id, appId: id });
  const reset = () =>
    useObservatoryStore.setState({
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
    });

  it("hands focus to the next window down when the active one closes or minimizes", () => {
    reset();
    const store = useObservatoryStore.getState();
    store.openWindow(win("a"));
    store.openWindow(win("b"));
    store.openWindow(win("c"));
    expect(useObservatoryStore.getState().activeWindowId).toBe("c");

    useObservatoryStore.getState().minimizeWindow("c");
    expect(useObservatoryStore.getState().activeWindowId).toBe("b");
    useObservatoryStore.getState().closeWindow("b");
    expect(useObservatoryStore.getState().activeWindowId).toBe("a");
    useObservatoryStore.getState().restoreWindow("c");
    expect(useObservatoryStore.getState().activeWindowId).toBe("c");
    useObservatoryStore.getState().closeWindow("c");
    useObservatoryStore.getState().closeWindow("a");
    expect(useObservatoryStore.getState().activeWindowId).toBeNull();
    reset();
  });
});

describe("app notifications", () => {
  const note = (id: string, appIds?: string[]) => ({
    id,
    message: id,
    createdAt: 1,
    appIds,
  });

  afterEach(() => useObservatoryStore.setState({ notifications: [] }));

  it("marks only the unread notices that name the app as read", () => {
    useObservatoryStore.setState({
      notifications: [
        note("lab", ["lab"]),
        note("both", ["lab", "projects"]),
        note("projects", ["projects"]),
        note("none"),
      ],
    });

    useObservatoryStore.getState().markAppNotificationsRead("lab");

    const read = Object.fromEntries(
      useObservatoryStore.getState().notifications.map((n) => [n.id, n.read]),
    );
    expect(read).toEqual({
      lab: true,
      both: true,
      projects: undefined,
      none: undefined,
    });
  });

  it("leaves the state alone when there is nothing to mark", () => {
    const before = useObservatoryStore.getState().notifications;

    useObservatoryStore.getState().markAppNotificationsRead("lab");

    expect(useObservatoryStore.getState().notifications).toBe(before);
  });
});
