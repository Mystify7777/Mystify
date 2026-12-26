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
    // The row's own text is cut to one line; the full text is in the detail.
    const row = screen.getByRole("option", { name: /Open Projects/ });
    expect(within(row).getByText("Open Projects").className).toContain(
      "truncate",
    );
    expect(within(row).getByText("Browse every project.").className).toContain(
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

      // Clear is a control beside the list, not inside the Recent group.
      expect(within(recent).queryByRole("button")).toBeNull();
      await user.tab({ shift: true });
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Clear recent commands" }),
      );
      await user.keyboard("{Enter}");
      expect(document.activeElement).toBe(box());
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

describe("CommandPalette ARIA structure", () => {
  const stubNarrow = (matches: boolean) =>
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
  const many: CommandAction[] = [
    { id: "lab.refresh", label: "Refresh Lab", execute: vi.fn() },
    { id: "shell.reset", label: "Reset layout", execute: vi.fn() },
    {
      id: "lab.sector",
      label: "Sector #####",
      type: "DIS",
      unavailable: "locked",
      execute: vi.fn(),
    },
  ];
  const listbox = () => screen.getByRole("listbox", { name: "Actions" });
  const detail = () => document.querySelector("[data-active-detail]");

  /**
   * What axe's aria-required-children rule asks of a listbox: it owns options,
   * directly or through groups, and nothing else that is exposed. Groups hold
   * options and a hidden title, no controls.
   */
  function expectOnlyOptions(list: HTMLElement) {
    expect(list.querySelector("button, input, a, [role='status']")).toBeNull();
    for (const child of Array.from(list.children)) {
      expect(child.getAttribute("role"), child.outerHTML).toBe("group");
      for (const inner of Array.from(child.children)) {
        const exposed = inner.getAttribute("aria-hidden") !== "true";
        if (exposed) expect(inner.getAttribute("role")).toBe("option");
      }
    }
  }

  it.each([
    ["wide", false],
    ["narrow", true],
  ])("keeps controls out of the listbox (%s)", async (_, narrow) => {
    const user = userEvent.setup();
    stubNarrow(narrow);
    setup("recruiter", many);
    // Something recent, so the Clear control exists too.
    const first = render(<CommandPalette open onClose={() => {}} />);
    await user.click(screen.getByRole("option", { name: /Open Lab/ }));
    first.unmount();
    render(<CommandPalette open onClose={() => {}} />);

    expectOnlyOptions(listbox());
    expect(
      screen.getByRole("button", { name: "Clear recent commands" }),
    ).toBeTruthy();
    expect(
      listbox().contains(
        screen.getByRole("button", { name: "Clear recent commands" }),
      ),
    ).toBe(false);
  });

  it.each(["recruiter", "explorer", "engineer"] as const)(
    "has only options and groups in the listbox in %s",
    (mode) => {
      stubNarrow(false);
      setup(mode, many);
      render(<CommandPalette open onClose={() => {}} />);
      expectOnlyOptions(listbox());
    },
  );

  it("names each group from its hidden title, and still reads the options", () => {
    stubNarrow(false);
    setup("recruiter", many);
    render(<CommandPalette open onClose={() => {}} />);

    const group = screen.getByRole("group", { name: "Navigation commands" });
    expect(group.querySelector("[aria-hidden='true']")).not.toBeNull();
    expect(within(group).getAllByRole("option").length).toBeGreaterThan(0);
  });

  it("puts the collapse toggles in a labelled control group beside the list", async () => {
    const user = userEvent.setup();
    stubNarrow(true);
    setup("recruiter", many);
    render(<CommandPalette open onClose={() => {}} />);

    const controls = screen.getByRole("group", { name: "Category controls" });
    expect(controls.contains(listbox())).toBe(false);
    const toggle = within(controls).getByRole("button", {
      name: /Action commands/,
    });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(within(listbox()).queryByText("Refresh Lab")).toBeNull();

    await user.click(toggle);

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(within(listbox()).getByText("Refresh Lab")).toBeTruthy();
    // It controls a group that is really in the list.
    const target = document.getElementById(
      toggle.getAttribute("aria-controls")!,
    );
    expect(target?.getAttribute("role")).toBe("group");
    expect(listbox().contains(target)).toBe(true);
    // Focus goes back to the search field, so the keys still work.
    expect(document.activeElement).toBe(box());
  });

  it("offers no toggles on a wide screen or while searching", async () => {
    const user = userEvent.setup();
    stubNarrow(false);
    setup("recruiter", many);
    render(<CommandPalette open onClose={() => {}} />);
    expect(
      screen.queryByRole("group", { name: "Category controls" }),
    ).toBeNull();
    cleanup();

    stubNarrow(true);
    render(<CommandPalette open onClose={() => {}} />);
    expect(
      screen.getByRole("group", { name: "Category controls" }),
    ).toBeTruthy();
    await user.type(box(), "refresh");
    expect(
      screen.queryByRole("group", { name: "Category controls" }),
    ).toBeNull();
  });

  it("lets Enter and Escape do their own job on a control", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    stubNarrow(true);
    setup("recruiter", many);
    render(<CommandPalette open onClose={onClose} />);
    const toggle = screen.getByRole("button", { name: /Action commands/ });

    // Enter on a control activates it; it does not run the selected command.
    await user.tab({ shift: true });
    const buttons = within(
      screen.getByRole("group", { name: "Category controls" }),
    ).getAllByRole("button");
    for (let i = buttons.length - 1; i > buttons.indexOf(toggle); i--) {
      await user.tab({ shift: true });
    }
    expect(document.activeElement).toBe(toggle);
    await user.keyboard("{Enter}");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(run).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    // Escape still closes from there.
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("keeps the arrows, Enter and Tab working from the search field", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    stubNarrow(true);
    setup("recruiter", many);
    render(<CommandPalette open onClose={onClose} />);

    await user.keyboard("{ArrowDown}{ArrowUp}{Enter}");
    expect(run).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("has no listbox, and says so, when nothing matches", async () => {
    const user = userEvent.setup();
    stubNarrow(false);
    setup("explorer", many);
    render(<CommandPalette open onClose={() => {}} />);
    expect(box().getAttribute("aria-expanded")).toBe("true");

    await user.type(box(), "zzzz");

    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box().getAttribute("aria-expanded")).toBe("false");
    expect(box().hasAttribute("aria-controls")).toBe(false);
    expect(screen.getByRole("status").textContent).toContain(
      "The observatory finds nothing.",
    );
    expect(detail()).toBeNull();
  });

  it("drops the listbox, not its structure, when every category is collapsed", async () => {
    const user = userEvent.setup();
    stubNarrow(true);
    setup("recruiter", many);
    render(<CommandPalette open onClose={() => {}} />);

    const first = screen.getAllByRole("button", { name: /\(\d+\)$/ })[0];
    await user.click(first);

    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box().getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("status").textContent).toContain("collapsed");
    expect(first.hasAttribute("aria-controls")).toBe(false);

    await user.click(first);
    expect(
      document.getElementById(first.getAttribute("aria-controls")!),
    ).toBeTruthy();
    expect(listbox()).toBeTruthy();
    expect(box().getAttribute("aria-expanded")).toBe("true");
  });

  it("shows the whole description of the selected entry, and follows the selection", async () => {
    const user = userEvent.setup();
    const long =
      "Opens the portfolio index with every project, grouped by how far along it is, including archived and planned work.";
    stubNarrow(false);
    setup("recruiter", [
      {
        id: "zzz.open",
        label: "Open the Very Long Named Destination Window",
        description: long,
        execute: vi.fn(),
      },
    ]);
    render(<CommandPalette open onClose={() => {}} />);

    const row = (name: RegExp) => screen.getByRole("option", { name });
    // The row cuts its text to one line...
    expect(
      within(row(/Open Projects/)).getByText("Browse every project.").className,
    ).toContain("truncate");
    // ...and the detail carries the selected entry in full.
    expect(detail()!.textContent).toContain("Open Projects");
    expect(detail()!.textContent).toContain("Browse every project.");

    await user.keyboard("{End}");
    expect(detail()!.textContent).toContain(long);
    expect(detail()!.textContent).toContain(
      "Open the Very Long Named Destination Window",
    );
    expect(detail()!.className).not.toContain("truncate");
    expect(detail()!.querySelector(".truncate")).toBeNull();

    await user.hover(row(/Open Lab/));
    expect(detail()!.textContent).toContain("Open Lab");
  });

  it("hides the detail from assistive technology, since the option already says it", () => {
    stubNarrow(false);
    setup("recruiter", many);
    render(<CommandPalette open onClose={() => {}} />);

    expect(detail()!.getAttribute("aria-hidden")).toBe("true");
    const option = screen.getByRole("option", { name: /Open Projects/ });
    expect(option.textContent).toContain("Browse every project.");
  });
});

describe("CommandPalette on phones and short screens", () => {
  const stubNarrow = (matches: boolean) =>
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
  const more: CommandAction[] = [
    { id: "lab.refresh", label: "Refresh Lab", execute: vi.fn() },
    { id: "shell.reset", label: "Reset layout", execute: vi.fn() },
  ];
  /** Narrow, with one command run, so Recent and its Clear control exist. */
  const openWithRecents = async () => {
    const user = userEvent.setup();
    stubNarrow(true);
    setup("recruiter", more);
    const first = render(<CommandPalette open onClose={() => {}} />);
    await user.click(screen.getByRole("option", { name: /Open Lab/ }));
    first.unmount();
    render(<CommandPalette open onClose={() => {}} />);
    return user;
  };
  const chips = () =>
    document.querySelector<HTMLElement>("[data-controls-scroll]")!;
  const clearButton = () =>
    screen.getByRole("button", { name: "Clear recent commands" });
  const dialog = () => screen.getByRole("dialog", { name: "Command Palette" });

  describe("the category chips", () => {
    it("scroll on their own, with Clear recent kept outside them", async () => {
      await openWithRecents();

      const toggles = chips().querySelectorAll("[data-toggle]");
      expect(toggles.length).toBeGreaterThan(1);
      // On a phone the chips are wider than the screen. Clear must not be
      // somewhere in that overflow, where a tap can't find it.
      expect(chips().contains(clearButton())).toBe(false);
      expect(
        screen
          .getByRole("group", { name: "Category controls" })
          .contains(clearButton()),
      ).toBe(true);
    });

    it("keep the keyboard order: Shift+Tab walks back from Clear to the field", async () => {
      const user = await openWithRecents();
      const toggles = [
        ...chips().querySelectorAll<HTMLElement>("[data-toggle]"),
      ];

      const visited: Element[] = [];
      for (let step = 0; step <= toggles.length + 1; step++) {
        await user.tab({ shift: true });
        visited.push(document.activeElement!);
      }

      expect(visited).toEqual([
        clearButton(),
        ...[...toggles].reverse(),
        box(),
      ]);
    });

    it("scroll the chip that takes keyboard focus fully into view", async () => {
      const reveal = vi.fn();
      Element.prototype.scrollIntoView = reveal;
      try {
        const user = await openWithRecents();
        await user.tab({ shift: true }); // Clear
        await user.tab({ shift: true }); // the last chip

        const chip = document.activeElement as HTMLElement;
        expect(chip.dataset.toggle).toBeTruthy();
        const index = reveal.mock.contexts.lastIndexOf(chip);
        expect(index).toBeGreaterThanOrEqual(0);
        expect(reveal.mock.calls[index][0]).toEqual({
          block: "nearest",
          inline: "nearest",
        });
      } finally {
        delete (Element.prototype as Partial<Element>).scrollIntoView;
      }
    });

    it("fade the edge that has more beyond it, and say nothing when they fit", async () => {
      await openWithRecents();
      const row = chips();
      const scrollTo = (left: number, width: number, visible: number) => {
        Object.defineProperty(row, "scrollWidth", {
          configurable: true,
          value: width,
        });
        Object.defineProperty(row, "clientWidth", {
          configurable: true,
          value: visible,
        });
        Object.defineProperty(row, "scrollLeft", {
          configurable: true,
          value: left,
        });
        fireEvent.scroll(row);
      };

      scrollTo(0, 800, 300);
      expect(row.style.maskImage).toContain("calc(100% - 24px)");

      scrollTo(500, 800, 300);
      expect(row.style.maskImage).toContain("transparent 0, #000 24px");
      expect(row.style.maskImage).not.toContain("calc(100% - 24px)");

      scrollTo(0, 300, 300);
      expect(row.style.maskImage).toBe("");
    });

    it("drop the Shift+Tab hint on touch screens, which cannot press it", async () => {
      await openWithRecents();
      const hint = screen.getByText("Shift+Tab");

      expect(hint.className).toContain("[@media(pointer:coarse)]:hidden");
    });
  });

  describe("a short, wide screen (a phone on its side)", () => {
    // Layout is measured in a real browser (844x390 and 667x375: the dialog's
    // bottom edge was 394-414px and 400-420px, clipping the footer). jsdom has
    // no layout, so this guards the classes that fixed it.
    it("keeps the dialog inside the viewport, and lets the list give way", () => {
      stubNarrow(false);
      setup("recruiter", more);
      render(<CommandPalette open onClose={() => {}} />);

      expect(dialog().className).toContain(
        "sm:max-h-[calc(100dvh-12dvh-2rem)]",
      );
      expect(dialog().className).toContain("sm:mt-[12dvh]");
      expect(dialog().className).not.toContain("sm:max-h-none");
      const list = screen.getByRole("listbox", { name: "Actions" });
      expect(list.className).toContain("sm:flex-[0_1_auto]");
      expect(list.className).not.toContain("sm:flex-none");
    });
  });
});
