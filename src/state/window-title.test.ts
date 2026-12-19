// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { useObservatoryStore } from "@/state/use-observatory-store";

const store = () => useObservatoryStore.getState();

beforeEach(() => {
  useObservatoryStore.setState({
    mode: "explorer",
    windows: [],
    activeWindowId: null,
    nextZIndex: 1,
    notifications: [],
  });
  store().openWindow({ id: "trash", title: "Recycle Bin", appId: "trash" });
  store().openWindow({ id: "lab", title: "Lab", appId: "lab" });
});

describe("setWindowTitle", () => {
  it("renames one window and leaves the others alone", () => {
    store().setWindowTitle("trash", "Archive Vault");
    expect(store().windows.map((w) => [w.id, w.title])).toEqual([
      ["trash", "Archive Vault"],
      ["lab", "Lab"],
    ]);
  });

  it("keeps focus order, state and placement when it renames", () => {
    const before = store().windows.find((w) => w.id === "trash")!;
    const active = store().activeWindowId;
    store().setWindowTitle("trash", "Null Container");
    const after = store().windows.find((w) => w.id === "trash")!;
    expect({ ...after, title: before.title }).toEqual(before);
    expect(store().activeWindowId).toBe(active);
  });

  it("changes nothing, and so notifies no one, for the same title", () => {
    const before = store().windows;
    store().setWindowTitle("trash", "Recycle Bin");
    expect(store().windows).toBe(before);
  });

  it("ignores a window that is not open", () => {
    const before = store().windows;
    store().setWindowTitle("ghost", "Anything");
    expect(store().windows).toBe(before);
  });
});
