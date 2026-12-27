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
import { afterEach, describe, expect, it, vi } from "vitest";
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

/** A screen `width` pixels wide: answers `(min-width: Npx)` and nothing else. */
const screenWidth = (width: number) =>
  vi.stubGlobal("matchMedia", (query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query);
    return {
      matches: min ? width >= Number(min[1]) : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  });

const open = async (mode: ObservatoryMode, app: string) => {
  window.localStorage.setItem("observatory.mode", mode);
  act(() =>
    useObservatoryStore.setState({
      mode,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    }),
  );
  render(<ObservatoryShell />);
  const user = userEvent.setup();
  await user.click(
    within(screen.getByRole("navigation", { name: "Applications" })).getByRole(
      "button",
      { name: app },
    ),
  );
  return user;
};
const layout = () =>
  document.querySelector("[data-window]")?.getAttribute("data-layout");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("windows on small screens", () => {
  it.each([
    [390, "a phone"],
    [768, "a tablet in portrait"],
    [1023, "a window just under desktop width"],
  ])("are one sheet at %ipx, %s", async (width) => {
    screenWidth(width);
    await open("explorer", "Projects");
    expect(layout()).toBe("single");
    // A sheet is not moved or resized, so it has neither handle.
    expect(screen.queryByRole("button", { name: /^Resize / })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Move / })).toBeNull();
  });

  it.each([
    [1024, "a tablet in landscape"],
    [1440, "a desktop"],
  ])("float at %ipx, %s", async (width) => {
    screenWidth(width);
    await open("engineer", "Projects");
    expect(layout()).toBe("floating");
    expect(screen.getAllByRole("button", { name: /^Resize / })).toHaveLength(8);
  });

  it("keeps only the foreground sheet accessible and restores focus on switching or closing", async () => {
    screenWidth(390);
    const user = await open("explorer", "Projects");
    const dock = within(
      screen.getByRole("navigation", { name: "Applications" }),
    );
    const projects = document.querySelector<HTMLElement>(
      '[data-window="projects"]',
    )!;
    await user.click(dock.getByRole("button", { name: "More" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "More" })).getByRole("button", {
        name: "Profile",
      }),
    );
    await screen.findByRole("region", { name: "Profile" });
    const profile = document.querySelector<HTMLElement>(
      '[data-window="profile"]',
    )!;
    expect(projects.closest("[hidden]")).toBeTruthy();
    expect(profile.closest("[hidden]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Close Projects" })).toBeNull();
    await user.click(dock.getByRole("button", { name: "Projects" }));
    expect(projects.closest("[hidden]")).toBeNull();
    expect(profile.closest("[hidden]")).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(projects));
    await user.click(screen.getByRole("button", { name: "Close Projects" }));
    expect(profile.closest("[hidden]")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(profile));
  });
});

describe("compact navigation", () => {
  it("keeps four labeled destinations and puts secondary tools in More", async () => {
    screenWidth(390);
    await open("explorer", "Projects");
    const nav = within(
      screen.getByRole("navigation", { name: "Applications" }),
    );
    expect(
      nav.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Home", "Projects", "Journey", "More"]);
    await userEvent.click(nav.getByRole("button", { name: "More" }));
    expect(
      within(screen.getByRole("dialog", { name: "More" })).getByRole("button", {
        name: "Discover",
      }),
    ).toBeTruthy();
  });

  it("keeps the dock at desktop widths", async () => {
    screenWidth(1440);
    await open("explorer", "Projects");
    expect(
      screen
        .getByRole("navigation", { name: "Applications" })
        .hasAttribute("data-compact-nav"),
    ).toBe(false);
  });
});
