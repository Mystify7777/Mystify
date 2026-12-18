// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CommandPalette } from "@/components/shell/command-palette";
import {
  COMMAND_RECENTS_KEY,
  resetRecentsMemory,
} from "@/components/shell/command-recents";
import type { CommandAction } from "@/components/shell/types";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

const run = vi.fn();
const setup = (
  mode: ObservatoryMode = "recruiter",
  extra: CommandAction[] = [],
) =>
  act(() => {
    useObservatoryStore.setState({ mode, commands: [] });
    const { registerCommand } = useObservatoryStore.getState();
    registerCommand({
      id: "projects.open",
      label: "Open Projects",
      description: "Browse every project.",
      execute: run,
    });
    registerCommand({ id: "lab.open", label: "Open Lab", execute: vi.fn() });
    registerCommand({
      id: "shell.open-palette",
      label: "Open Command Palette",
      palette: false, // as the shell declares it
      execute: vi.fn(),
    });
    extra.forEach(registerCommand);
  });

beforeEach(() => {
  window.localStorage.clear();
  resetRecentsMemory();
});

afterEach(() => {
  cleanup();
  run.mockReset();
  vi.unstubAllGlobals();
  act(() => useObservatoryStore.setState({ mode: null, commands: [] }));
});

const box = () => screen.getByRole("combobox", { name: "Search actions" });

describe("CommandPalette", () => {
  it("moves through options with the arrow keys and runs one with Enter", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    setup();
    render(<CommandPalette open onClose={onClose} />);

    const [first, second] = screen.getAllByRole("option");
    expect(first.getAttribute("aria-selected")).toBe("true");
    expect(box().getAttribute("aria-activedescendant")).toBe(first.id);

    await user.keyboard("{ArrowDown}");
    expect(second.getAttribute("aria-selected")).toBe("true");
    await user.keyboard("{ArrowDown}{ArrowUp}{ArrowUp}{Enter}");

    expect(run).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("gives every row the fixed 48px height and one line per text", () => {
    setup();
    render(<CommandPalette open onClose={() => {}} />);

    for (const option of screen.getAllByRole("option")) {
      expect(option.className).toContain("h-12");
    }
    const title = screen.getByText("Open Projects");
    expect(title.className).toContain("truncate");
    expect(screen.getByText("Browse every project.").className).toContain(
      "truncate",
    );
  });

  it("keeps focus in the field on Tab, and Escape or Ctrl+K closes", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    setup();
    render(<CommandPalette open onClose={onClose} />);

    await user.tab();
    expect(document.activeElement).toBe(box());
    await user.keyboard("{Escape}");
    await user.keyboard("{Control>}k{/Control}");

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("cycles categories with Tab and Shift+Tab", async () => {
    const user = userEvent.setup();
    setup("recruiter", [
      { id: "lab.refresh", label: "Refresh Lab", execute: vi.fn() },
      { id: "shell.reset", label: "Reset layout", execute: vi.fn() },
    ]);
    render(<CommandPalette open onClose={() => {}} />);
    const selected = () =>
      screen
        .getAllByRole("option")
        .find((item) => item.getAttribute("aria-selected") === "true")
        ?.textContent;

    expect(selected()).toContain("Open Projects");
    await user.tab();
    expect(selected()).toContain("Refresh Lab");
    await user.tab();
    expect(selected()).toContain("Reset layout");
    await user.tab();
    expect(selected()).toContain("Open Projects");
    await user.tab({ shift: true });
    expect(selected()).toContain("Reset layout");
    expect(document.activeElement).toBe(box());
  });

  it("never lists the command that opens the palette", () => {
    setup();
    render(<CommandPalette open onClose={() => {}} />);

    expect(screen.queryByText("Open Command Palette")).toBeNull();
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it("says nothing matched in the mode's own words", async () => {
    const user = userEvent.setup();
    setup("engineer");
    render(<CommandPalette open onClose={() => {}} />);

    await user.type(box(), "zzz");

    expect(screen.getByRole("status").textContent).toContain(
      "0 commands matched query.",
    );
    expect(screen.getByRole("status").textContent).toContain(
      "Refine or expand.",
    );
    expect(screen.getByRole("dialog").getAttribute("data-mode")).toBe(
      "engineer",
    );
  });

  it("opens from Ctrl+K and from / outside a text field only", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    setup();
    render(
      <>
        <input aria-label="elsewhere" />
        <CommandPalette open={false} onClose={() => {}} onOpen={onOpen} />
      </>,
    );

    await user.keyboard("/");
    await user.keyboard("{Control>}k{/Control}");
    expect(onOpen).toHaveBeenCalledTimes(2);

    await user.click(screen.getByLabelText("elsewhere"));
    await user.keyboard("/");
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  describe("modifier keys", () => {
    const windowed = () => {
      const plain = vi.fn();
      const inWindow = vi.fn();
      const background = vi.fn();
      return {
        plain,
        inWindow,
        background,
        both: {
          id: "live.open.demo",
          label: "Open live: Demo",
          execute: plain,
          executeInNewWindow: inWindow,
          executeInBackground: background,
        } satisfies CommandAction,
      };
    };

    it("Shift+Enter and Ctrl+Enter run only the action the command supports", async () => {
      const user = userEvent.setup();
      const { both, plain, inWindow, background } = windowed();
      setup("recruiter", [both]);
      const onClose = vi.fn();
      render(<CommandPalette open onClose={onClose} />);
      await user.type(box(), "demo");

      await user.keyboard("{Shift>}{Enter}{/Shift}");
      expect(inWindow).toHaveBeenCalledOnce();
      expect(plain).not.toHaveBeenCalled();
      expect(onClose).toHaveBeenCalledOnce();

      await user.keyboard("{Control>}{Enter}{/Control}");
      expect(background).toHaveBeenCalledOnce();
      expect(plain).not.toHaveBeenCalled();
    });

    it("does nothing when the command does not support the modifier", async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      setup();
      render(<CommandPalette open onClose={onClose} />);

      await user.keyboard("{Shift>}{Enter}{/Shift}");
      await user.keyboard("{Control>}{Enter}{/Control}");
      await user.keyboard("{Alt>}{Enter}{/Alt}");

      expect(run).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });

    it("shows the New Window cue only for commands that support it", async () => {
      const user = userEvent.setup();
      const { both } = windowed();
      setup("recruiter", [both]);
      render(<CommandPalette open onClose={() => {}} />);

      const row = (name: string) =>
        screen.getByRole("option", { name: new RegExp(name) });
      expect(row("Open Projects").querySelector("svg")).toBeNull();
      expect(row("Open live").getAttribute("aria-keyshortcuts")).toBe(
        "Shift+Enter",
      );
      const cue = row("Open live").querySelector("span[title]");
      expect(cue?.className).toContain("opacity-0");
      await user.hover(row("Open live"));
      expect(cue?.className).toContain("opacity-100");
    });
  });

  describe("unavailable commands", () => {
    it("shows locked and disabled entries, and never runs them", async () => {
      const user = userEvent.setup();
      const locked = vi.fn();
      const off = vi.fn();
      setup("engineer", [
        {
          id: "lab.sector",
          label: "Sector #####",
          type: "DIS",
          unavailable: "locked",
          execute: locked,
        },
        {
          id: "chaos.open",
          label: "Open Chaos Controls",
          unavailable: "disabled",
          execute: off,
        },
      ]);
      const onClose = vi.fn();
      render(<CommandPalette open onClose={onClose} />);

      const sector = screen.getByRole("option", { name: /Sector/ });
      expect(sector.getAttribute("aria-disabled")).toBe("true");
      expect(sector.textContent).toContain("Locked");
      const chaos = screen.getByRole("group", { name: "Chaos controls" });
      expect(within(chaos).getByText("Disabled")).toBeTruthy();

      await user.click(sector);
      await user.click(within(chaos).getByRole("option"));
      expect(locked).not.toHaveBeenCalled();
      expect(off).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe("recent commands", () => {
    it("remembers what ran, per mode, and can be cleared", async () => {
      const user = userEvent.setup();
      setup("recruiter");
      const first = render(<CommandPalette open onClose={() => {}} />);
      await user.click(screen.getByRole("option", { name: /Open Lab/ }));
      first.unmount();

      render(<CommandPalette open onClose={() => {}} />);
      const recent = screen.getByRole("group", { name: "Recent commands" });
      expect(within(recent).getByText("Open Lab")).toBeTruthy();
      expect(within(recent).getByText("now")).toBeTruthy();

      await user.click(within(recent).getByRole("button", { name: "Clear" }));
      expect(
        screen.queryByRole("group", { name: "Recent commands" }),
      ).toBeNull();
      cleanup();

      // Another mode never saw it.
      setup("engineer");
      render(<CommandPalette open onClose={() => {}} />);
      expect(
        screen.queryByRole("group", { name: "Recent commands" }),
      ).toBeNull();
    });

    it("calls the section by the mode's own name and ignores bad storage", () => {
      window.localStorage.setItem(COMMAND_RECENTS_KEY, "{broken");
      setup("explorer");
      render(<CommandPalette open onClose={() => {}} />);
      expect(
        screen.queryByRole("group", { name: "Recently observed" }),
      ).toBeNull();
      expect(screen.getAllByRole("option")).toHaveLength(2);
    });
  });

  describe("narrow screens", () => {
    const stubNarrow = (matches: boolean) =>
      vi.stubGlobal(
        "matchMedia",
        vi.fn(() => ({
          matches,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        })),
      );

    it("is a bottom sheet whose categories collapse until opened", async () => {
      const user = userEvent.setup();
      stubNarrow(true);
      setup("recruiter", [
        { id: "lab.refresh", label: "Refresh Lab", execute: vi.fn() },
      ]);
      render(<CommandPalette open onClose={() => {}} />);

      expect(screen.getByRole("dialog").getAttribute("data-layout")).toBe(
        "sheet",
      );
      expect(screen.queryByText("Refresh Lab")).toBeNull();
      expect(screen.getAllByRole("option")).toHaveLength(2);

      await user.click(screen.getByRole("button", { name: /Action commands/ }));
      expect(screen.getByText("Refresh Lab")).toBeTruthy();

      // Searching opens everything.
      await user.type(box(), "refresh");
      expect(screen.getAllByRole("option")).toHaveLength(1);
    });

    it("reaches collapsed categories with Tab alone", async () => {
      const user = userEvent.setup();
      stubNarrow(true);
      setup("recruiter", [
        { id: "lab.refresh", label: "Refresh Lab", execute: vi.fn() },
        { id: "shell.reset", label: "Reset layout", execute: vi.fn() },
      ]);
      render(<CommandPalette open onClose={() => {}} />);
      const selected = () =>
        screen
          .getAllByRole("option")
          .find((item) => item.getAttribute("aria-selected") === "true")
          ?.textContent;

      expect(screen.queryByText("Refresh Lab")).toBeNull();
      await user.tab();
      expect(selected()).toContain("Refresh Lab");
      expect(
        screen
          .getByRole("button", { name: /Action commands/ })
          .getAttribute("aria-expanded"),
      ).toBe("true");
      await user.tab();
      expect(selected()).toContain("Reset layout");
      await user.keyboard("{Enter}");
      expect(document.activeElement).toBe(box());
    });

    it("closes from its own button", async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      stubNarrow(true);
      setup();
      render(<CommandPalette open onClose={onClose} />);

      await user.click(
        screen.getByRole("button", { name: "Close command palette" }),
      );
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("keeps the desktop dialog on wide screens", () => {
      stubNarrow(false);
      setup();
      render(<CommandPalette open onClose={() => {}} />);
      expect(screen.getByRole("dialog").getAttribute("data-layout")).toBe(
        "dialog",
      );
    });
  });
});
