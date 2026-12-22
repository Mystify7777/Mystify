// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MODE_ORDER } from "@/components/modes/mode-gateway";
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

const reset = (mode: ObservatoryMode | null) =>
  act(() =>
    useObservatoryStore.setState({
      mode,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
    }),
  );

beforeEach(() => reset(null));
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  reset(null);
});

const dock = () =>
  within(
    screen
      .getByRole("navigation", { name: "Applications" })
      .closest("[data-chrome-zone='bottom']") as HTMLElement,
  );
const projectsWindow = () => screen.queryByRole("region", { name: "Projects" });

describe.each(MODE_ORDER)("shell entry points in %s mode", (mode) => {
  const renderShell = () => {
    window.localStorage.setItem("observatory.mode", mode);
    reset(mode);
    render(<ObservatoryShell />);
    return userEvent.setup();
  };

  it("opens the project index from the dock", async () => {
    const user = renderShell();

    await user.click(dock().getByRole("button", { name: "Projects" }));

    // Explorer opens on the Showcase; the other modes on the index.
    expect(
      projectsWindow()!.querySelector(
        mode === "explorer" ? "[data-story]" : '[data-view="index"]',
      ),
    ).not.toBeNull();
    expect(dock().getAllByRole("button", { name: "Projects" })).toHaveLength(1);
  });

  it("opens Profile from the status bar in every mode", async () => {
    const user = renderShell();

    const statusBar = screen.getByRole("banner");
    await user.click(
      within(statusBar).getByRole("button", { name: "Open profile" }),
    );

    expect(
      document.querySelector('[data-window="profile"] [data-app="profile"]'),
    ).not.toBeNull();
    expect(screen.getByText("Aryan Kumar")).toBeTruthy();
  });

  it("opens the command palette, and Escape returns focus", async () => {
    const user = renderShell();
    const trigger = dock().getByRole("button", { name: "Commands" });

    await user.click(trigger);
    expect(document.activeElement).toBe(
      screen.getByRole("combobox", { name: "Search actions" }),
    );

    await user.tab();
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

describe("dock", () => {
  it("restores a minimized project where the visitor left it", async () => {
    reset("explorer");
    render(<ObservatoryShell />);
    const user = userEvent.setup();

    await user.click(dock().getByRole("button", { name: "Projects" }));
    await user.click(
      document.querySelector<HTMLElement>(
        '[data-project-entry="cybershield"]',
      )!,
    );
    await user.click(screen.getByRole("button", { name: "Minimize Projects" }));
    await user.click(dock().getByRole("button", { name: "Projects" }));

    expect(
      projectsWindow()!.querySelector('[data-project="cybershield"]'),
    ).not.toBeNull();
  });

  it("offers no launchers before a mode is chosen, and no empty dock either", () => {
    render(<ObservatoryShell />);

    expect(
      screen.queryByRole("navigation", { name: "Applications" }),
    ).toBeNull();
  });
});
