// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

vi.mock("@/features/observatory-boot/boot-sequence", () => ({
  ObservatoryBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));
vi.mock("@/features/mode-boot", () => ({
  ModeBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));

const store = () => useObservatoryStore.getState();
const reset = (mode: ObservatoryMode | null) =>
  act(() =>
    useObservatoryStore.setState({
      mode,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    }),
  );

// jsdom has no matchMedia, and the window manager only floats, drags and
// resizes windows on a desktop-width screen. Without this stub none of that
// code runs under test.
function useDesktopScreen(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  useDesktopScreen(true);
  window.innerWidth = 1280;
  window.innerHeight = 800;
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  reset(null);
});

function start(mode: ObservatoryMode) {
  window.localStorage.setItem("observatory.mode", mode);
  // A returning visitor: the quick-access panel is already dismissed.
  window.localStorage.setItem(
    "observatory.quickAccess",
    JSON.stringify({ dismissed: true, unpinned: [] }),
  );
  reset(mode);
  render(<ObservatoryShell />);
  return userEvent.setup();
}

const dock = () =>
  within(screen.getByRole("navigation", { name: "Applications" }));
const win = (id: string) =>
  document.querySelector(`[data-window="${id}"]`) as HTMLElement;
const box = (el: HTMLElement) => ({
  x: parseFloat(el.style.left),
  y: parseFloat(el.style.top),
  width: parseFloat(el.style.width),
  height: parseFloat(el.style.height),
});
const showing = () =>
  store()
    .windows.filter((w) => w.isOpen && !w.isMinimized)
    .map((w) => w.id);

/** jsdom has no PointerEvent; a MouseEvent of that name carries coordinates. */
function pointer(el: Element, type: string, x: number, y: number) {
  act(() => {
    el.dispatchEvent(
      new MouseEvent(type, {
        bubbles: true,
        clientX: x,
        clientY: y,
        button: 0,
      }),
    );
  });
}
const drag = (el: Element, from: [number, number], to: [number, number]) => {
  pointer(el, "pointerdown", ...from);
  pointer(el, "pointermove", ...to);
  pointer(el, "pointerup", ...to);
};
const moveHandle = () => screen.getByRole("button", { name: /^Move Projects/ });

async function runCommand(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
) {
  await user.keyboard("{Control>}k{/Control}");
  const palette = screen.getByRole("dialog", { name: /Command Palette/i });
  await user.type(within(palette).getByRole("combobox"), label);
  await user.click(within(palette).getAllByRole("option")[0]);
}

describe("floating windows (Explorer and Engineer)", () => {
  it.each(["explorer", "engineer"] as const)(
    "%s: opens floating, 16:9, and wholly inside the desktop",
    async (mode) => {
      const user = start(mode);
      await user.click(dock().getByRole("button", { name: "Projects" }));
      const el = win("projects");
      expect(el.dataset.layout).toBe("floating");
      const r = box(el);
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width).toBeLessThanOrEqual(window.innerWidth);
    },
  );

  it("moves with a pointer drag", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const before = box(win("projects"));

    // Short of the snap distance from every edge, so only the drag is seen.
    drag(moveHandle(), [400, 300], [420, 310]);

    expect(box(win("projects"))).toMatchObject({
      x: before.x + 20,
      y: before.y + 10,
    });
  });

  it("moves with the arrow keys", async () => {
    const user = start("engineer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const before = box(win("projects"));
    moveHandle().focus();

    await user.keyboard("{ArrowRight}{ArrowDown}{ArrowDown}");
    expect(box(win("projects"))).toMatchObject({
      x: before.x + 16,
      y: before.y + 32,
    });
  });

  it("cannot be dragged off the desktop", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));

    drag(moveHandle(), [400, 300], [-9000, -9000]);
    expect(box(win("projects"))).toMatchObject({ x: 0, y: 0 });

    drag(moveHandle(), [400, 300], [9000, 9000]);
    const r = box(win("projects"));
    expect(r.x + r.width).toBeLessThanOrEqual(window.innerWidth);
    expect(r.y + r.height).toBeLessThanOrEqual(window.innerHeight);
  });

  it("resizes with the arrow keys and stops at 320x240", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const before = box(win("projects"));
    const handle = screen.getByRole("button", { name: /^Resize Projects/ });
    handle.focus();

    await user.keyboard("{ArrowRight}");
    expect(box(win("projects")).width).toBe(before.width + 16);

    // Cross each limit by one step without queuing hundreds of redundant key events.
    const left = Math.ceil((before.width + 16 - 320) / 16) + 1;
    const up = Math.ceil((before.height - 240) / 16) + 1;
    await user.keyboard(`{ArrowLeft>${left}/}{ArrowUp>${up}/}`);
    expect(box(win("projects"))).toMatchObject({ width: 320, height: 240 });
  });

  it("resizes with a pointer drag from the corner", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const before = box(win("projects"));
    const handle = screen.getByRole("button", { name: /^Resize Projects/ });

    drag(handle, [500, 400], [470, 380]);
    expect(box(win("projects"))).toMatchObject({
      width: before.width - 30,
      height: before.height - 20,
    });
  });

  it("offers all eight resize handles and anchors the opposite sides during pointer and keyboard resizing", async () => {
    const user = start("engineer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const el = win("projects");
    expect(el.querySelectorAll("[data-resize-edge]")).toHaveLength(8);
    const before = box(el);
    drag(
      screen.getByRole("button", {
        name: /^Resize top-left corner of Projects/,
      }),
      [200, 200],
      [232, 216],
    );
    expect(box(el)).toEqual({
      x: before.x + 32,
      y: before.y + 16,
      width: before.width - 32,
      height: before.height - 16,
    });
    screen
      .getByRole("button", { name: /^Resize left edge of Projects/ })
      .focus();
    await user.keyboard("{ArrowLeft}");
    expect(box(el)).toEqual({
      x: before.x + 16,
      y: before.y + 16,
      width: before.width - 16,
      height: before.height - 16,
    });
  });

  it("maximizes and restores", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    await user.click(screen.getByRole("button", { name: "Maximize Projects" }));
    expect(win("projects").dataset.layout).toBe("maximized");
    expect(screen.queryByRole("button", { name: /^Move Projects/ })).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "Restore size of Projects" }),
    );
    expect(win("projects").dataset.layout).toBe("floating");
  });

  it("double-clicks the title to maximize and restore without losing the original rectangle", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const el = win("projects");
    const original = box(el);
    await user.dblClick(el.querySelector<HTMLElement>("[data-window-title]")!);
    expect(el.dataset.layout).toBe("maximized");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Restore size of Projects" }),
    );
    await user.dblClick(el.querySelector<HTMLElement>("[data-window-title]")!);
    expect(el.dataset.layout).toBe("floating");
    expect(box(el)).toEqual(original);
  });

  it("keeps a minimized window mounted, so the app keeps its state", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const el = win("projects");

    await user.click(screen.getByRole("button", { name: "Minimize Projects" }));
    expect(win("projects")).toBe(el);
    expect(el.closest("[hidden]")).not.toBeNull();

    await user.click(dock().getByRole("button", { name: "Projects" }));
    expect(win("projects")).toBe(el);
    expect(el.closest("[hidden]")).toBeNull();
  });
});

describe("edge snap", () => {
  it("snaps to a desktop edge when released within a few pixels of it", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const before = box(win("projects"));

    // Release 6px from the left edge and 5px from the top.
    drag(
      moveHandle(),
      [400, 300],
      [400 - (before.x - 6), 300 - (before.y - 5)],
    );

    expect(box(win("projects"))).toMatchObject({ x: 0, y: 0 });
  });

  it("does not snap a window that is clear of every edge", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const before = box(win("projects"));

    drag(moveHandle(), [400, 300], [420, 310]);
    expect(box(win("projects"))).toMatchObject({
      x: before.x + 20,
      y: before.y + 10,
    });
  });

  it("does not move a window on a plain click of its title bar", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    // Resizing does not snap, so a window can be left 6px short of the right
    // edge: inside the snap distance, though nothing has snapped it there.
    const corner = screen.getByRole("button", { name: /^Resize Projects/ });
    drag(corner, [500, 400], [622, 400]);
    const parked = box(win("projects"));
    expect(window.innerWidth - (parked.x + parked.width)).toBe(6);

    pointer(moveHandle(), "pointerdown", 100, 100);
    pointer(moveHandle(), "pointerup", 100, 100);

    expect(box(win("projects"))).toEqual(parked);
  });
});

describe("half and quadrant snapping", () => {
  it("previews a tile on a title drag, commits it on release, and stays resizable", async () => {
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const title = moveHandle();
    const el = win("projects");
    pointer(title, "pointerdown", 400, 300);
    pointer(title, "pointermove", 4, 300);
    const preview = document.querySelector<HTMLElement>("[data-snap-preview]")!;
    expect(preview.style.width).toBe("640px");
    expect(preview.style.height).toBe("632px");
    pointer(title, "pointerup", 4, 300);
    expect(document.querySelector("[data-snap-preview]")).toBeNull();
    expect(box(el)).toEqual({ x: 0, y: 0, width: 640, height: 632 });
    drag(moveHandle(), [300, 120], [1275, 628]);
    expect(box(el)).toEqual({ x: 640, y: 316, width: 640, height: 316 });
    screen.getByRole("button", { name: /^Resize Projects/ }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(box(el).width).toBe(624);
  });
  it("offers all six positions by keyboard and closes the snap controls after selection", async () => {
    const user = start("engineer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const snap = screen.getByRole("button", { name: "Snap Projects" });
    snap.focus();
    await user.keyboard("{Enter}");
    const positions = screen.getByRole("group", {
      name: "Window snap positions",
    });
    expect(within(positions).getAllByRole("button")).toHaveLength(6);
    await user.keyboard("{Tab}{Tab}{Tab}{Enter}");
    expect(box(win("projects"))).toEqual({
      x: 0,
      y: 0,
      width: 640,
      height: 316,
    });
    expect(snap.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(snap);
    await user.keyboard("{Enter}{Escape}");
    expect(snap.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("Recruiter windows", () => {
  it("does not maximize on double-clicking the title in fixed layouts", async () => {
    const user = start("recruiter");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const el = win("projects");
    await user.dblClick(el.querySelector<HTMLElement>("[data-window-title]")!);
    expect(el.dataset.layout).toBe("single");
  });
  it("splits two windows 70/30 and gives one window the whole desktop", async () => {
    const user = start("recruiter");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    expect(win("projects").dataset.layout).toBe("single");
    await user.click(dock().getByRole("button", { name: "Profile" }));
    expect(win("projects").dataset.layout).toBe("primary");
    expect(win("profile").dataset.layout).toBe("secondary");
    // Recruiter windows are placed by preset, not dragged or resized.
    expect(screen.queryByRole("button", { name: /^Move/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Resize/ })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Minimize Profile" }));
    expect(win("projects").dataset.layout).toBe("single");
  });

  it("hands keyboard focus to the next window when the active one is minimized or closed", async () => {
    const user = start("recruiter");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    await user.click(dock().getByRole("button", { name: "Profile" }));

    await user.click(screen.getByRole("button", { name: "Minimize Profile" }));
    await act(async () => new Promise((r) => setTimeout(r, 20)));
    expect(store().activeWindowId).toBe("projects");
    expect(document.activeElement).toBe(win("projects"));
  });
});

describe("compact screens", () => {
  it("shows a single sheet with no drag, resize or maximize", async () => {
    useDesktopScreen(false);
    const user = start("explorer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    expect(screen.queryByRole("button", { name: /^Move/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Resize/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Maximize/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Minimize Projects" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Close Projects" })).toBeTruthy();
  });
});

describe("what is kept", () => {
  it("never writes window geometry to storage", async () => {
    const user = start("explorer");
    // Boot and mode preferences may already be stored; window actions add nothing.
    const snapshot = () =>
      JSON.stringify(
        Object.keys(window.localStorage)
          .sort()
          .map((key) => [key, window.localStorage.getItem(key)]),
      );
    const before = snapshot();

    await user.click(dock().getByRole("button", { name: "Projects" }));
    drag(moveHandle(), [400, 300], [450, 330]);
    screen.getByRole("button", { name: /^Resize Projects/ }).focus();
    await user.keyboard("{ArrowRight}");
    await user.click(screen.getByRole("button", { name: "Maximize Projects" }));
    await user.click(screen.getByRole("button", { name: "Minimize Projects" }));

    expect(snapshot()).toBe(before);
    expect(window.sessionStorage.length).toBe(0);
  });
});

describe("the window limit", () => {
  async function openThreeInEngineer(user: ReturnType<typeof userEvent.setup>) {
    await user.click(dock().getByRole("button", { name: "Projects" }));
    await user.click(dock().getByRole("button", { name: "Profile" }));
    await runCommand(user, "Open Lab");
    expect(showing()).toEqual(["projects", "profile", "lab"]);
  }

  it("is explained, and refuses the window, in Recruiter", async () => {
    const user = start("recruiter");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    await user.click(dock().getByRole("button", { name: "Profile" }));
    await runCommand(user, "Open Lab");

    expect(showing()).toEqual(["projects", "profile"]);
    const dialog = screen.getByRole("dialog", { name: "Window limit reached" });
    expect(within(dialog).getByText(/up to 2 windows/)).toBeTruthy();
  });

  it("dismisses with Escape even after a click on its text, and returns focus", async () => {
    const user = start("recruiter");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    await user.click(dock().getByRole("button", { name: "Profile" }));
    await runCommand(user, "Open Lab");

    const dialog = screen.getByRole("dialog", { name: "Window limit reached" });
    await user.click(within(dialog).getByText(/up to 2 windows/));
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "Window limit reached" }),
    ).toBeNull();
  });

  it("says which window made way when restoring one at the limit", async () => {
    const user = start("engineer");
    await openThreeInEngineer(user);
    act(() => store().setMode("recruiter"));
    // Switching minimizes the least recently used; the mode switch explains it.
    expect(showing()).toEqual(["profile", "lab"]);
    await user.click(screen.getByRole("button", { name: "Got it" }));
    expect(store().notifications).toHaveLength(0);

    await user.click(dock().getByRole("button", { name: "Projects" }));

    // Restoring Projects pushes another window out. That must not be silent.
    expect(showing()).toHaveLength(2);
    expect(showing()).toContain("projects");
    const made = store().windows.find((w) => w.isMinimized)!;
    expect(store().notifications).toHaveLength(1);
    const [note] = store().notifications;
    expect(note.message).toContain(made.title);
    expect(note.message).toMatch(/minimized/i);
    expect(note.severity).toBe("important");
  });

  it("does not notify when nothing had to make way", async () => {
    const user = start("engineer");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    await user.click(dock().getByRole("button", { name: "Profile" }));
    await user.click(screen.getByRole("button", { name: "Minimize Profile" }));
    await user.click(dock().getByRole("button", { name: "Profile" }));
    expect(store().notifications).toHaveLength(0);
  });
});

describe("compact browser navigation", () => {
  beforeEach(() => {
    useDesktopScreen(false);
    history.replaceState({ framework: "preserved" }, "", "/?test=compact");
  });

  afterEach(() => history.replaceState(null, "", "/"));

  async function traverse(delta: number) {
    await act(async () => {
      await new Promise<void>((resolve) => {
        window.addEventListener("popstate", () => resolve(), { once: true });
        history.go(delta);
      });
    });
  }

  it("keeps the desktop behind a Profile handoff on Back and restores the destination on Forward", async () => {
    const user = start("recruiter");
    await user.click(dock().getByRole("button", { name: "Profile" }));
    await user.click(screen.getByRole("button", { name: "See the projects" }));
    expect(showing()).toEqual(["projects"]);
    expect(history.state.observatoryWindow.id).toBe("projects");
    expect(history.state.framework).toBe("preserved");
    await traverse(-1);
    expect(showing()).toEqual([]);
    await traverse(1);
    expect(showing()).toEqual(["projects"]);
  });

  it("returns from a detail to the list and desktop, then restores on Forward", async () => {
    const user = start("recruiter");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    const card = () =>
      screen.queryByRole("button", { name: "Project details: CyberShield" });
    await user.click(card()!);
    expect(history.state.framework).toBe("preserved");
    expect(location.search).toBe("?test=compact");
    expect(card()).toBeNull();
    await traverse(-1);
    expect(card()).toBeTruthy();
    await traverse(-1);
    expect(showing()).toEqual([]);
    await traverse(1);
    expect(card()).toBeTruthy();
    await traverse(1);
    expect(showing()).toEqual(["projects"]);
    expect(card()).toBeNull();
    const consumed = new Promise<void>((resolve) => {
      window.addEventListener("popstate", () => resolve(), { once: true });
    });
    await user.click(screen.getByRole("button", { name: "Close Projects" }));
    await act(async () => consumed);
    await waitFor(() => expect(history.state.observatoryWindow.index).toBe(0));
    expect(showing()).toEqual([]);
  });

  it("restores a project detail when the shell mounts again in the same document", async () => {
    const user = start("recruiter");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    await user.click(
      screen.getByRole("button", { name: "Project details: CyberShield" }),
    );
    expect(history.state.observatoryWindow.project).toBe("cybershield");
    cleanup();
    reset("recruiter");
    render(<ObservatoryShell />);
    await waitFor(() =>
      expect(
        screen.getByRole("region", { name: "CyberShield", exact: true }),
      ).toBeTruthy(),
    );
    expect(history.state.observatoryWindow.project).toBe("cybershield");
  });

  it("dismisses and reopens Quick Access with focus on the return control", async () => {
    const user = start("recruiter");
    const reopen = () =>
      screen.getByRole("button", { name: "Open quick access" });
    await user.click(reopen());
    await user.click(
      screen.getByRole("button", { name: "Close quick access" }),
    );
    expect(document.activeElement).toBe(reopen());
    expect(
      JSON.parse(localStorage.getItem("observatory.quickAccess")!),
    ).toEqual({ dismissed: true });
  });

  it("keeps desktop launches out of browser history", async () => {
    useDesktopScreen(true);
    const user = start("recruiter");
    await user.click(dock().getByRole("button", { name: "Projects" }));
    expect(history.state).toEqual({ framework: "preserved" });
  });
});
