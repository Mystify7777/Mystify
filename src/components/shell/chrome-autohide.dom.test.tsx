// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHROME_STORAGE_KEY,
  forgetChromePreference,
} from "@/components/shell/chrome-visibility";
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

const root = document.documentElement;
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

// A desktop with a mouse (or not): every media query answers the same.
function screenWith(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("min-width: 1024px")
      ? window.innerWidth >= 1024
      : matches,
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
  screenWith(true);
  window.innerWidth = 1280;
  window.innerHeight = 800;
});
afterEach(() => {
  cleanup();
  act(() => forgetChromePreference());
  window.localStorage.clear();
  reset(null);
});

function start(mode: ObservatoryMode) {
  window.localStorage.setItem("observatory.mode", mode);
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
const openProjects = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(dock().getByRole("button", { name: "Projects" }));

async function runCommand(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
) {
  await user.keyboard("{Control>}k{/Control}");
  const palette = screen.getByRole("dialog", { name: /Command Palette/i });
  await user.type(within(palette).getByRole("combobox"), label);
  await user.click(within(palette).getAllByRole("option")[0]);
}

describe("a maximized window", () => {
  it("takes the whole screen and hides the chrome, and gives both back", async () => {
    const user = start("explorer");
    await openProjects(user);
    expect(root.dataset.chrome).toBeUndefined();

    await user.click(
      screen.getByRole("button", { name: /^Maximize Projects/ }),
    );

    expect(root.dataset.chrome).toBe("auto");
    expect(win("projects").className).toMatch(/\binset-0\b/);
    expect(win("projects").className).toMatch(/rounded-none/);

    await user.click(
      screen.getByRole("button", { name: /^Restore size of Projects/ }),
    );

    expect(root.dataset.chrome).toBeUndefined();
    expect(win("projects").className).not.toMatch(/\binset-0\b/);
  });

  it("gives the chrome back once the window is closed", async () => {
    const user = start("explorer");
    await openProjects(user);
    await user.click(
      screen.getByRole("button", { name: /^Maximize Projects/ }),
    );
    expect(root.dataset.chrome).toBe("auto");

    await user.click(screen.getByRole("button", { name: /^Close Projects/ }));

    expect(root.dataset.chrome).toBeUndefined();
  });

  it("leaves the chrome alone where nothing could bring it back", async () => {
    window.innerWidth = 390;
    screenWith(false);
    const user = start("explorer");
    await openProjects(user);

    // A narrow screen has no floating window and so no Maximize at all.
    expect(screen.queryByRole("button", { name: /^Maximize/ })).toBeNull();
    expect(root.dataset.chrome).toBeUndefined();
  });
});

describe("Fill Workspace", () => {
  it.each(["explorer", "engineer"] as const)(
    "fills the viewport in %s while retaining drag and resize and restores the old size",
    async (mode) => {
      const user = start(mode);
      await openProjects(user);
      const el = win("projects");
      const original = [
        el.style.left,
        el.style.top,
        el.style.width,
        el.style.height,
      ];
      await user.click(
        screen.getByRole("button", { name: "Fill Workspace with Projects" }),
      );
      expect(root.dataset.chrome).toBe("auto");
      expect(el.dataset.layout).toBe("floating");
      expect(el.style.left).toBe("0px");
      expect(el.style.top).toBe("0px");
      expect(el.style.width).toBe("1280px");
      expect(el.style.height).toBe("800px");
      const resize = screen.getByRole("button", { name: /^Resize Projects/ });
      resize.focus();
      await user.keyboard("{ArrowLeft}{ArrowUp}");
      expect(el.style.width).toBe("1264px");
      expect(el.style.height).toBe("784px");
      screen.getByRole("button", { name: /^Move Projects/ }).focus();
      await user.keyboard("{ArrowRight}{ArrowDown}");
      expect(el.style.left).toBe("16px");
      expect(el.style.top).toBe("16px");
      await user.click(
        screen.getByRole("button", {
          name: "Restore workspace size of Projects",
        }),
      );
      expect(root.dataset.chrome).toBeUndefined();
      expect([
        el.style.left,
        el.style.top,
        el.style.width,
        el.style.height,
      ]).toEqual(original);
    },
  );
  it("is unavailable for Recruiter's fixed layout", async () => {
    const user = start("recruiter");
    await openProjects(user);
    expect(screen.queryByRole("button", { name: /Fill Workspace/ })).toBeNull();
  });
});

describe("window chrome across perspectives", () => {
  it.each(["Maximize Projects", "Fill Workspace with Projects"])(
    "releases the %s chrome request on switching to Recruiter",
    async (action) => {
      const user = start("explorer");
      await openProjects(user);
      await user.click(screen.getByRole("button", { name: action }));
      expect(root.dataset.chrome).toBe("auto");
      act(() => useObservatoryStore.getState().setMode("recruiter"));
      expect(win("projects").dataset.layout).toBe("single");
      expect(root.dataset.chrome).toBeUndefined();
      act(() => useObservatoryStore.getState().setMode("engineer"));
      expect(root.dataset.chrome).toBe("auto");
      expect(win("projects").dataset.layout).toBe(
        action.startsWith("Maximize") ? "maximized" : "floating",
      );
    },
  );
});

describe("Auto-hide Status Bar and Dock", () => {
  it("hides the chrome while a window is showing, and remembers the choice", async () => {
    const user = start("engineer");
    await openProjects(user);
    expect(root.dataset.chrome).toBeUndefined();

    await runCommand(user, "Auto-hide");

    expect(root.dataset.chrome).toBe("auto");
    expect(window.localStorage.getItem(CHROME_STORAGE_KEY)).toBe("autohide");
    // The window is not maximized: it keeps its own size and position.
    expect(win("projects").dataset.layout).toBe("floating");
  });

  it("does not hide an empty desktop, where the dock is the way in", async () => {
    const user = start("explorer");

    await runCommand(user, "Auto-hide");

    expect(window.localStorage.getItem(CHROME_STORAGE_KEY)).toBe("autohide");
    expect(root.dataset.chrome).toBeUndefined();

    await openProjects(user);
    expect(root.dataset.chrome).toBe("auto");
  });

  it("turns back off from the same command, renamed", async () => {
    const user = start("explorer");
    await openProjects(user);
    await runCommand(user, "Auto-hide");
    expect(root.dataset.chrome).toBe("auto");

    await runCommand(user, "Always Show");

    expect(root.dataset.chrome).toBeUndefined();
    expect(window.localStorage.getItem(CHROME_STORAGE_KEY)).toBe("pinned");
  });

  it("is listed as unavailable on a screen with no pointer to use", async () => {
    screenWith(false);
    const user = start("explorer");

    await user.keyboard("{Control>}k{/Control}");
    const palette = screen.getByRole("dialog", { name: /Command Palette/i });
    await user.type(within(palette).getByRole("combobox"), "Auto-hide");

    const option = within(palette).getAllByRole("option")[0]!;
    expect(option.textContent).toMatch(/Auto-hide Status Bar and Dock/);
    expect(option.getAttribute("aria-disabled")).toBe("true");
  });

  it("starts hidden for a visitor who chose it last time", async () => {
    window.localStorage.setItem(CHROME_STORAGE_KEY, "autohide");
    const user = start("explorer");

    await openProjects(user);

    expect(root.dataset.chrome).toBe("auto");
  });
});
