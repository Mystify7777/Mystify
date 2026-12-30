// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { getProjects } from "@/data/registry/store";
import { DiscoverApp } from "@/features/explorer/discover-app";
import { useObservatoryStore } from "@/state/use-observatory-store";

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
vi.mock("@/features/recruiter/boot-sequence", () => ({
  RecruiterBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));

const store = () => useObservatoryStore.getState();
const reset = () => {
  window.localStorage.clear();
  act(() =>
    useObservatoryStore.setState({
      mode: null,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
      commands: [],
    }),
  );
};
beforeEach(() => {
  reset();
  screenSize(true);
});
afterEach(() => {
  cleanup();
  reset();
});

const card = (id: string) =>
  document.querySelector(`[data-explorer-card="${id}"]`) as HTMLElement;
const projectsWindow = () => screen.queryByRole("region", { name: "Projects" });
const shown = () =>
  projectsWindow()?.querySelector("article")?.getAttribute("data-project");
const shownMode = () =>
  projectsWindow()?.querySelector("article")?.getAttribute("data-mode");
const open = () =>
  userEvent.click(screen.getByRole("button", { name: "Open full project" }));

/**
 * Applications launch from the Applications dock. The desktop shows live
 * project icons, so there is no launcher on it to find.
 */
const dock = () =>
  within(screen.getByRole("navigation", { name: "Applications" }));

/** jsdom has no matchMedia. The window manager reads it to choose between
 * floating windows (a desktop-sized screen) and full-width sheets (a phone). */
function screenSize(desktop: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: desktop,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

async function openDiscover() {
  await userEvent.click(dock().getByRole("button", { name: "Discover" }));
  // The helper checks its own setup, so a broken setup reads as one rather
  // than as a mysterious failure in every test that uses it.
  expect(await screen.findByRole("region", { name: "Discover" })).toBeTruthy();
}

function startShell() {
  window.localStorage.setItem("observatory.mode", "explorer");
  render(<ObservatoryShell />);
}

async function startExplorer() {
  startShell();
  await openDiscover();
}

/** What the dock says about an application, in words (its aria-describedby). */
const dockState = (button: HTMLElement) =>
  (button.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent)
    .join(" ");
const discoverButton = () => dock().getByRole("button", { name: "Discover" });
const discoverWindow = () => screen.queryByRole("region", { name: "Discover" });
const openWindows = () => store().windows.filter((w) => w.isOpen);

describe("Discover opens the shared Projects window by stable project id", () => {
  // One test per project: a failure names the project, and the catalogue can
  // grow without one long test running into the timeout.
  it.each(getProjects().map((project) => project.id))(
    "reaches %s, at Explorer depth",
    async (id) => {
      await startExplorer();
      await userEvent.click(card(id));
      await open();
      expect(shown()).toBe(id);
      expect(shownMode()).toBe("explorer");
    },
  );

  it("covers the whole catalogue", () => {
    expect(getProjects().length).toBeGreaterThan(0);
    expect(new Set(getProjects().map((project) => project.id)).size).toBe(
      getProjects().length,
    );
  });

  it("follows a related project to that project, not the one it came from", async () => {
    await startExplorer();
    await userEvent.click(card("halotask"));
    await userEvent.click(
      document.querySelector('[data-explorer-related="shopstock"]')!,
    );
    await open();
    expect(shown()).toBe("shopstock");
  });

  it("follows the version chain to the version chosen", async () => {
    await startExplorer();
    await userEvent.click(card("aquaveda-v1"));
    await userEvent.click(
      document.querySelector('[data-explorer-evolution="aquaveda-v2"]')!,
    );
    await open();
    expect(shown()).toBe("aquaveda-v2");
  });

  it("reuses the one Projects window rather than opening another", async () => {
    await startExplorer();
    await userEvent.click(card("cybershield"));
    await open();
    await userEvent.click(card("stocksphere"));
    await open();

    expect(shown()).toBe("stocksphere");
    expect(
      store()
        .windows.filter((w) => w.isOpen)
        .map((w) => w.id)
        .sort(),
    ).toEqual(["discover", "projects"]);
  });

  it("keeps Discover open, and its selection, after opening a project", async () => {
    await startExplorer();
    await userEvent.click(card("cybershield"));
    await open();
    expect(screen.getByRole("region", { name: "Discover" })).toBeTruthy();
    expect(
      document
        .querySelector("[data-explorer-inspector]")
        ?.getAttribute("data-explorer-inspector"),
    ).toBe("cybershield");
  });

  it("is refused with an explanation at the window limit, and Discover is left as it was", async () => {
    await startExplorer();
    // Explorer allows four windows: Discover plus three more fill them.
    for (const name of ["Profile", "Terminal", "Journey"]) {
      await userEvent.click(
        within(
          screen.getByRole("navigation", { name: "Applications" }),
        ).getByRole("button", { name }),
      );
    }
    expect(store().windows.filter((w) => w.isOpen)).toHaveLength(4);

    await userEvent.click(card("halotask"));
    await open();

    expect(projectsWindow()).toBeNull();
    expect(
      screen.getByRole("dialog", { name: "Window limit reached" }),
    ).toBeTruthy();
    expect(
      document
        .querySelector("[data-explorer-inspector]")
        ?.getAttribute("data-explorer-inspector"),
    ).toBe("halotask");
  });
});

describe("the desktop and the dock", () => {
  it("are separate landmarks: applications launch from the dock, not the desktop", () => {
    startShell();
    const desktop = screen.getByRole("region", { name: "Explorer desktop" });
    const dockNav = screen.getByRole("navigation", { name: "Applications" });
    expect(desktop.contains(dockNav)).toBe(false);
    expect(
      within(dockNav).getByRole("button", { name: "Discover" }),
    ).toBeTruthy();
  });
});

describe.each([
  { screen: "a desktop-sized screen", desktop: true, layout: "floating" },
])("opening Discover from the Applications dock on $screen", (size) => {
  beforeEach(() => {
    screenSize(size.desktop);
    startShell();
  });

  it("offers Discover as a named button in a labelled navigation landmark", () => {
    expect(
      screen.getByRole("navigation", { name: "Applications" }),
    ).toBeTruthy();
    expect(discoverButton()).toBeTruthy();
    // Nothing is open yet, and the dock does not claim otherwise.
    expect(discoverWindow()).toBeNull();
    expect(discoverButton().getAttribute("aria-current")).toBeNull();
    expect(dockState(discoverButton())).toBe("");
  });

  it("opens Discover's window, in this screen's layout, showing the catalogue", async () => {
    await userEvent.click(discoverButton());

    const win = await screen.findByRole("region", { name: "Discover" });
    expect(win.getAttribute("data-layout")).toBe(size.layout);
    expect(
      within(win).getByRole("heading", { level: 1, name: "Projects" }),
    ).toBeTruthy();
    expect(win.querySelectorAll("[data-explorer-card]")).toHaveLength(
      getProjects().length,
    );
    // The dock now marks it as the active window, in words as well as state.
    expect(discoverButton().getAttribute("aria-current")).toBe("true");
    expect(dockState(discoverButton())).toBe("Active window");
  });

  it("opens with the keyboard: Enter and Space", async () => {
    for (const key of ["{Enter}", " "]) {
      discoverButton().focus();
      await userEvent.keyboard(key);
      expect(
        await screen.findByRole("region", { name: "Discover" }),
      ).toBeTruthy();
      await userEvent.click(
        screen.getByRole("button", { name: "Close Discover" }),
      );
      expect(discoverWindow()).toBeNull();
    }
  });

  it("reuses its one window when opened again", async () => {
    await userEvent.click(discoverButton());
    await userEvent.click(discoverButton());
    expect(openWindows().map((w) => w.id)).toEqual(["discover"]);
    expect(discoverButton().getAttribute("aria-current")).toBe("true");
  });

  it("goes to the background when another window opens, and the dock brings it back", async () => {
    await userEvent.click(discoverButton());
    await userEvent.click(dock().getByRole("button", { name: "Projects" }));

    // Projects is on top; Discover is still open, just behind it.
    const projects = dock().getByRole("button", { name: "Projects" });
    expect(projects.getAttribute("aria-current")).toBe("true");
    expect(discoverButton().getAttribute("aria-current")).toBeNull();
    expect(dockState(discoverButton())).toBe("Open in the background");
    const background = document.querySelector('[data-window="discover"]');
    expect(background).not.toBeNull();
    expect(Boolean(discoverWindow())).toBe(size.desktop);
    expect(Boolean(background!.closest("[hidden]"))).toBe(!size.desktop);

    await userEvent.click(discoverButton());
    expect(discoverButton().getAttribute("aria-current")).toBe("true");
    expect(projects.getAttribute("aria-current")).toBeNull();
    expect(
      document
        .querySelector('[data-window="discover"]')!
        .getAttribute("data-active"),
    ).toBe("true");
    expect(openWindows()).toHaveLength(2);
  });

  it("is restored from the dock after being minimized", async () => {
    await userEvent.click(discoverButton());
    await userEvent.click(
      screen.getByRole("button", { name: "Minimize Discover" }),
    );
    expect(discoverWindow()).toBeNull(); // hidden, and out of the accessibility tree

    await userEvent.click(discoverButton());
    expect(discoverWindow()).not.toBeNull();
    expect(discoverButton().getAttribute("aria-current")).toBe("true");
  });

  it(
    size.desktop
      ? "can be moved and resized by keyboard"
      : "is a full sheet with nothing to drag or resize",
    async () => {
      await userEvent.click(discoverButton());
      const moveHandle = screen.queryByRole("button", {
        name: /^Move Discover/,
      });
      const resizeHandle = screen.queryByRole("button", {
        name: /^Resize Discover/,
      });
      expect(moveHandle !== null).toBe(size.desktop);
      expect(resizeHandle !== null).toBe(size.desktop);
      // Every screen can still minimize and close.
      expect(
        screen.getByRole("button", { name: "Minimize Discover" }),
      ).toBeTruthy();
      expect(
        screen.getByRole("button", { name: "Close Discover" }),
      ).toBeTruthy();
    },
  );

  it("still reaches the shared Projects window from there", async () => {
    await userEvent.click(discoverButton());
    await userEvent.click(card("halotask"));
    await open();

    expect(shown()).toBe("halotask");
    expect(shownMode()).toBe("explorer");
    // On a phone Projects is a sheet over Discover; Discover stays one tap away.
    await userEvent.click(discoverButton());
    expect(discoverButton().getAttribute("aria-current")).toBe("true");
  });
});

describe("opening Discover from compact More", () => {
  beforeEach(() => {
    screenSize(false);
    startShell();
  });

  it("opens the catalogue with a keyboard and keeps the four destinations", async () => {
    const user = userEvent.setup();
    const nav = within(
      screen.getByRole("navigation", { name: "Applications" }),
    );
    expect(nav.getAllByRole("button").map((item) => item.textContent)).toEqual([
      "Home",
      "Projects",
      "Journey",
      "More",
    ]);
    nav.getByRole("button", { name: "More" }).focus();
    await user.keyboard("{Enter}");
    const sheet = within(screen.getByRole("dialog", { name: "More" }));
    await user.click(sheet.getByRole("button", { name: "Discover" }));
    const win = await screen.findByRole("region", { name: "Discover" });
    expect(win.getAttribute("data-layout")).toBe("single");
    expect(win.querySelectorAll("[data-explorer-card]")).toHaveLength(
      getProjects().length,
    );
    expect(
      store().windows.filter((item) => item.id === "discover"),
    ).toHaveLength(1);
  });
});

describe("Discover on its own, without the shell's command", () => {
  const renderDiscover = () => render(<DiscoverApp />);

  it("runs the shell's command for exactly the project chosen", async () => {
    const execute = vi.fn();
    act(() =>
      useObservatoryStore.setState({
        commands: [
          { id: "projects.open.halotask", label: "x", execute },
          { id: "projects.open.shopstock", label: "y", execute: vi.fn() },
        ],
      }),
    );
    renderDiscover();
    await userEvent.click(card("halotask"));
    await open();
    expect(execute).toHaveBeenCalledTimes(1);
    expect(store().notifications).toHaveLength(0);
  });

  it("says so, instead of doing nothing, when the shell has no command for it", async () => {
    renderDiscover();
    await userEvent.click(card("halotask"));
    await open();

    expect(store().notifications).toHaveLength(1);
    const [note] = store().notifications;
    expect(note.message).toBe(
      "HaloTask Pro could not be opened from here. Try the Projects window.",
    );
    expect(note.severity).toBe("warning");
    expect(note.appIds).toEqual(["discover"]);
  });

  it("does not throw for a command that is registered for a different project", async () => {
    act(() =>
      useObservatoryStore.setState({
        commands: [
          { id: "projects.open.shopstock", label: "y", execute: vi.fn() },
        ],
      }),
    );
    renderDiscover();
    await userEvent.click(card("halotask"));
    await open();
    expect(store().notifications).toHaveLength(1);
  });
});
