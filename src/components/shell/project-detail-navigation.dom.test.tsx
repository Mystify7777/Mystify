// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { useSessionLog } from "@/components/shell/session-log";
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
vi.mock("@/features/recruiter/boot-sequence", () => ({
  RecruiterBootSequence: ({ onComplete }: { onComplete: () => void }) => {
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

const reset = (mode: ObservatoryMode | null) =>
  act(() => {
    useSessionLog.setState({ entries: [] });
    useObservatoryStore.setState({
      mode,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    });
  });

function start(mode: ObservatoryMode) {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("min-width"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
  window.localStorage.setItem("observatory.mode", mode);
  window.localStorage.setItem(
    "observatory.quickAccess",
    JSON.stringify({ dismissed: true }),
  );
  reset(mode);
  render(<ObservatoryShell />);
  return userEvent.setup();
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  reset(null);
});

const icon = (id: string) =>
  document.querySelector<HTMLAnchorElement>(`[data-desktop-icon="${id}"]`)!;
const open = () =>
  useObservatoryStore
    .getState()
    .windows.filter((item) => item.isOpen)
    .map((item) => item.id);
// The project the detail is showing, by its registry ID.
const shown = () =>
  document.querySelector("article[data-project]")?.getAttribute("data-project");
const actionBar = () =>
  screen.queryByRole("region", { name: "Project actions" });

describe("project selection is detail-first in every mode", () => {
  it.each(["recruiter", "explorer", "engineer"] as const)(
    "%s: selecting a project shows its detail and launches nothing",
    async (mode) => {
      const user = start(mode);
      await user.click(icon("cybershield"));

      expect(open()).toEqual(["projects"]);
      expect(shown()).toBe("cybershield");
      expect(screen.queryByTitle("CyberShield")).toBeNull();
    },
  );
});

describe("project actions follow what the registry supports", () => {
  it("a verified deployment offers launch, a new tab, and its repository", async () => {
    const user = start("explorer");
    await user.click(icon("cybershield"));

    const bar = within(actionBar()!);
    expect(bar.getByRole("button", { name: "Open project" })).toBeTruthy();
    expect(
      bar.getByRole("link", { name: /Open in new tab/ }).getAttribute("href"),
    ).toBe("https://cyber-shield-eight.vercel.app");
    expect(
      bar.getByRole("link", { name: /Repository/ }).getAttribute("href"),
    ).toBe("https://github.com/Mystify7777/CyberShield");
    // It has an authored investigation, so it offers the Engineer action.
    expect(
      bar.getByRole("button", { name: "Inspect in Engineer mode" }),
    ).toBeTruthy();
  });

  it("a project that is not deployed has no launch, tab or live indicator", () => {
    start("recruiter");
    act(() =>
      useObservatoryStore
        .getState()
        .commands.find((command) => command.id === "projects.open.devlens")
        ?.execute(),
    );

    expect(shown()).toBe("devlens");
    expect(actionBar()?.textContent ?? "").not.toMatch(
      /Open project|new tab|live/i,
    );
    expect(screen.queryByTitle("DevLens")).toBeNull();
  });

  it("launching is its own step, and the site appears only then", async () => {
    const user = start("engineer");
    await user.click(icon("stocksphere"));
    expect(open()).toEqual(["projects"]);

    await user.click(screen.getByRole("button", { name: "Open project" }));

    expect(open()).toEqual(["projects", "live:stocksphere"]);
  });
});

describe("project context across modes", () => {
  it("keeps the selected project when the mode changes", async () => {
    const user = start("recruiter");
    await user.click(icon("halotask"));
    expect(shown()).toBe("halotask");

    for (const mode of ["explorer", "engineer", "recruiter"] as const) {
      act(() => useObservatoryStore.getState().setMode(mode));
      expect(shown()).toBe("halotask");
      expect(open()).toContain("projects");
    }
  });

  it("offers the investigation only where one is authored, and enters Engineer with the project", async () => {
    const user = start("explorer");
    // StockSphere is live but has no authored investigation.
    await user.click(icon("stocksphere"));
    expect(
      screen.queryByRole("button", { name: "Inspect in Engineer mode" }),
    ).toBeNull();

    await user.click(icon("halotask"));
    await user.click(
      screen.getByRole("button", { name: "Inspect in Engineer mode" }),
    );

    expect(useObservatoryStore.getState().mode).toBe("engineer");
    expect(open()).toContain("engine-room");
    // The Engine Room is on this project, and the detail is still there.
    expect(
      screen.getByRole("button", { name: /Open .*HaloTask.* in Projects/ }),
    ).toBeTruthy();
    expect(shown()).toBe("halotask");
  });

  it("returns to the Engine Room that a project was opened from", async () => {
    const user = start("engineer");
    await user.click(icon("cybershield"));
    expect(screen.queryByRole("button", { name: /Back to/ })).toBeNull();

    // Open the Engine Room, then ask it for a project.
    act(() => {
      useObservatoryStore
        .getState()
        .commands.find((command) => command.id === "engine-room.open")
        ?.execute();
    });
    await user.click(screen.getByRole("button", { name: "By project" }));
    await user.click(
      screen.getByRole("button", { name: /Open .* in Projects/ }),
    );
    const back = screen.getByRole("button", { name: /Back to Engine Room/ });

    await user.click(back);

    expect(useObservatoryStore.getState().activeWindowId).toBe("engine-room");
  });
});
