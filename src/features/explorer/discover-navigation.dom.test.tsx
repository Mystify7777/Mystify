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
beforeEach(reset);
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

async function startExplorer() {
  window.localStorage.setItem("observatory.mode", "explorer");
  render(<ObservatoryShell />);
  await userEvent.click(
    within(screen.getByRole("region", { name: "Explorer desktop" })).getByRole(
      "button",
      { name: /Discover/ },
    ),
  );
}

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
    for (const name of ["Profile", "Lab", "Credentials"]) {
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
