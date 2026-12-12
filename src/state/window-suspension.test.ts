import { afterEach, describe, expect, it } from "vitest";
import { useObservatoryStore } from "@/state/use-observatory-store";

const store = () => useObservatoryStore.getState();
const open = (id: string) => store().openWindow({ id, title: id, appId: id });
const find = (id: string) => store().windows.find((item) => item.id === id);

afterEach(() =>
  useObservatoryStore.setState({
    windows: [],
    activeWindowId: null,
    nextZIndex: 1,
  }),
);

describe("window suspension", () => {
  it("keeps identity, stacking and minimized state across a round trip", () => {
    open("lab");
    open("engine-room");
    store().minimizeWindow("engine-room");
    const before = find("engine-room")!;

    store().suspendWindow("engine-room");
    expect(find("engine-room")).toMatchObject({
      isOpen: false,
      isSuspended: true,
      isMinimized: true,
      zIndex: before.zIndex,
    });

    store().resumeWindow("engine-room");
    expect(find("engine-room")).toMatchObject({
      isOpen: true,
      isSuspended: false,
      isMinimized: true,
      zIndex: before.zIndex,
    });
    expect(store().windows).toHaveLength(2);
  });

  it("hands focus to the next window, and resume does not take it back", () => {
    open("lab");
    open("engine-room");
    expect(store().activeWindowId).toBe("engine-room");

    store().suspendWindow("engine-room");
    expect(store().activeWindowId).toBe("lab");

    store().resumeWindow("engine-room");
    expect(store().activeWindowId).toBe("lab");
  });

  it("ignores windows that are closed, absent or not suspended", () => {
    open("lab");
    store().suspendWindow("nope");
    store().resumeWindow("lab");
    store().resumeWindow("nope");
    expect(find("lab")).toMatchObject({ isOpen: true });
    expect(find("lab")?.isSuspended).toBeUndefined();
  });

  it("opening a suspended window again clears the suspension", () => {
    open("engine-room");
    store().suspendWindow("engine-room");
    open("engine-room");

    expect(find("engine-room")).toMatchObject({
      isOpen: true,
      isSuspended: false,
    });
    expect(store().windows).toHaveLength(1);
  });
});
