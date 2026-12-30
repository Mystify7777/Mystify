// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

/**
 * A realistic `matchMedia`: a desktop-width screen with a mouse, plus a touch
 * screen when `touch` is set (a hybrid: `pointer` stays fine, `any-pointer`
 * is coarse). Only the queries the shell asks are answered.
 */
function stubMedia({
  touch = false,
  desktop = !touch,
}: { touch?: boolean; desktop?: boolean } = {}) {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("min-width")
      ? desktop
      : query.includes("any-pointer: coarse")
        ? touch
        : false, // the main pointer is always a mouse: a hybrid laptop
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
}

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

function start(mode: ObservatoryMode, dismissed = true) {
  window.localStorage.setItem("observatory.mode", mode);
  if (dismissed) {
    window.localStorage.setItem(
      "observatory.quickAccess",
      JSON.stringify({ dismissed: true }),
    );
  }
  reset(mode);
  render(<ObservatoryShell />);
  return userEvent.setup();
}

const icon = (id: string) =>
  document.querySelector<HTMLAnchorElement>(`[data-desktop-icon="${id}"]`)!;
const iconIds = () =>
  [...document.querySelectorAll("[data-desktop-icon]")].map((el) =>
    el.getAttribute("data-desktop-icon"),
  );
const openWindows = () =>
  useObservatoryStore
    .getState()
    .windows.filter((item) => item.isOpen)
    .map((item) => item.id);
const liveWindows = () =>
  useObservatoryStore
    .getState()
    .windows.filter((item) => item.id.startsWith("live:") && item.isOpen);

const originalMatchMedia = window.matchMedia;
beforeEach(() => stubMedia());
afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
  window.localStorage.clear();
  reset(null);
});

describe("Explorer and Engineer desktops", () => {
  it.each(["explorer", "engineer"] as const)(
    "%s lists projects with a recorded URL and no app launchers",
    (mode) => {
      start(mode);
      expect(iconIds()).toEqual([
        "cybershield",
        "halotask",
        "stocksphere",
        "aquaveda-v0",
        "aquaveda-v2",
        "shopstock",
      ]);
      expect(icon("cybershield").textContent).toContain("Verified live");
      expect(icon("halotask").textContent).toContain("Verified live");
      const desktop = screen.getByRole("region", {
        name: `${mode === "explorer" ? "Explorer" : "Engineer"} desktop`,
      });
      expect(within(desktop).queryByRole("button")).toBeNull();
    },
  );

  it("shows each site's own icon and falls back to a letter if it fails", () => {
    start("explorer");
    const img = icon("cybershield").querySelector("img")!;
    expect(img.getAttribute("src")).toBe(
      "https://cyber-shield-eight.vercel.app/favicon.ico",
    );
    expect(img.getAttribute("referrerpolicy")).toBe("no-referrer");
    fireEvent.error(img);
    expect(icon("cybershield").querySelector("img")).toBeNull();
    expect(icon("cybershield").textContent).toContain("C");
  });

  it("keeps the embedding hint after the frame fires load", async () => {
    const user = start("explorer");
    await user.click(icon("cybershield"));
    await user.click(screen.getByRole("button", { name: "Open project" }));
    const frame = screen.getByTitle("CyberShield");
    fireEvent.load(frame);
    expect(
      screen.getByText(/If this stays blank, the site may not allow embedding/),
    ).toBeTruthy();
  });

  it("opens its details first, and the site only from the Open project action", async () => {
    const user = start("explorer");
    await user.click(icon("cybershield"));

    expect(openWindows()).toEqual(["projects"]);
    expect(liveWindows()).toEqual([]);
    expect(screen.queryByTitle("CyberShield")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Open project" }));

    expect(liveWindows().map((item) => item.id)).toEqual(["live:cybershield"]);
    const frame = screen.getByTitle("CyberShield") as HTMLIFrameElement;
    expect(frame.tagName).toBe("IFRAME");
    expect(frame.getAttribute("src")).toBe(
      "https://cyber-shield-eight.vercel.app",
    );
    expect(frame.getAttribute("sandbox")).not.toContain("allow-top-navigation");
    const link = screen.getByRole("link", {
      name: "Open CyberShield in a new tab",
    });
    expect(link.getAttribute("href")).toBe(
      "https://cyber-shield-eight.vercel.app",
    );
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  it("leaves a modified click to the browser, so it opens a tab", () => {
    start("explorer");
    const notPrevented = fireEvent.click(icon("cybershield"), {
      ctrlKey: true,
    });
    expect(notPrevented).toBe(true);
    expect(openWindows()).toEqual([]);
    // A plain click is intercepted and opens the details.
    expect(fireEvent.click(icon("cybershield"))).toBe(false);
    expect(openWindows()).toEqual(["projects"]);
  });

  it("opens the registry stop on compact touch screens without launching a site", () => {
    stubMedia({ touch: true });
    start("explorer");
    fireEvent.click(screen.getByRole("button", { name: /AquaVeda v1/ }));
    expect(openWindows()).toEqual(["projects"]);
    expect(liveWindows()).toEqual([]);
  });

  it("opens the details on a touch laptop too, never the site", () => {
    stubMedia({ touch: true, desktop: true });
    start("explorer");
    expect(fireEvent.click(icon("cybershield"))).toBe(false);
    expect(openWindows()).toEqual(["projects"]);
    expect(liveWindows()).toEqual([]);
  });

  it("lets the menu take clicks, though the desktop around it does not", () => {
    start("explorer");
    fireEvent.contextMenu(icon("stocksphere"), { clientX: 40, clientY: 40 });

    const menu = screen.getByRole("menu", { name: "StockSphere options" });
    // The icon column is pointer-events-none so the empty desktop stays
    // clickable. jsdom ignores CSS, so check the class that undoes it for the
    // menu: without it a click falls through to whatever sits beneath.
    expect(menu.closest("[data-desktop-icons]")?.className).toContain(
      "pointer-events-none",
    );
    expect(menu.className).toContain("pointer-events-auto");
  });

  it("offers a right-click menu with both choices and closes on Escape", async () => {
    const user = start("explorer");
    fireEvent.contextMenu(icon("stocksphere"), { clientX: 40, clientY: 40 });
    const menu = screen.getByRole("menu", { name: "StockSphere options" });
    const tab = within(menu).getByRole("menuitem", {
      name: /Open in new tab/,
    });
    expect(tab.getAttribute("href")).toBe(
      "https://stock-sphere-sable.vercel.app",
    );
    expect(document.activeElement).toBe(
      within(menu).getByRole("menuitem", { name: "View details" }),
    );

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(icon("stocksphere"));

    fireEvent.contextMenu(icon("stocksphere"), { clientX: 40, clientY: 40 });
    await user.click(screen.getByRole("menuitem", { name: "View details" }));
    expect(openWindows()).toEqual(["projects"]);
    expect(liveWindows()).toEqual([]);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("keeps a project window the visitor launched when the mode changes", async () => {
    const user = start("explorer");
    await user.click(icon("shopstock"));
    await user.click(screen.getByRole("button", { name: "Open project" }));
    expect(liveWindows()).toHaveLength(1);

    act(() => useObservatoryStore.getState().setMode("recruiter"));

    expect(liveWindows().map((item) => item.id)).toEqual(["live:shopstock"]);
  });

  it("opens a project from the command palette", async () => {
    const user = start("engineer");
    await user.keyboard("{Control>}k{/Control}");
    await user.type(screen.getByRole("combobox"), "Open live: StockSphere");
    await user.keyboard("{Enter}");
    expect(liveWindows().map((item) => item.id)).toEqual(["live:stocksphere"]);
  });
});

describe("Recruiter desktop", () => {
  it("retains compact actions while the project overview is hidden", async () => {
    stubMedia({ touch: true });
    const user = start("recruiter", false);
    await user.click(
      screen.getByRole("button", { name: "Close quick access" }),
    );
    const reopen = screen.getByRole("button", { name: "Open quick access" });
    expect(screen.getByRole("link", { name: "Résumé PDF" })).toBeTruthy();
    expect(
      screen
        .getByRole("region", { name: "Recruiter overview" })
        .querySelector("[data-flagship]"),
    ).toBeNull();
    await user.click(reopen);
    expect(document.querySelectorAll("[data-flagship]")).toHaveLength(4);
    expect(iconIds()).toEqual([]);
  });

  it("keeps the quick access panel on a first visit, with no icons", () => {
    start("recruiter", false);
    expect(iconIds()).toEqual([]);
    expect(screen.queryByRole("button", { name: /Unpin/ })).toBeNull();
  });

  it("shows the featured projects as icons after dismissal, and no pins", () => {
    start("recruiter");
    expect(iconIds()).toEqual([
      "aquaveda-v2",
      "halotask",
      "cybershield",
      "stocksphere",
    ]);
    expect(screen.queryByRole("button", { name: /Unpin/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Open quick access" }),
    ).toBeTruthy();
  });

  it("opens a featured project's details, not its site", async () => {
    const user = start("recruiter");
    await user.click(icon("cybershield"));
    expect(openWindows()).toEqual(["projects"]);
    expect(liveWindows()).toEqual([]);
  });

  it("still reads an older save that listed unpinned modules", () => {
    window.localStorage.setItem(
      "observatory.quickAccess",
      JSON.stringify({ dismissed: true, unpinned: ["profile"] }),
    );
    window.localStorage.setItem("observatory.mode", "recruiter");
    reset("recruiter");
    render(<ObservatoryShell />);
    expect(iconIds()).toHaveLength(4);
  });
});
