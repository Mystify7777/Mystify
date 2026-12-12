// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommandPalette } from "@/components/shell/command-palette";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

const run = vi.fn();
const setup = (mode: ObservatoryMode = "recruiter") =>
  act(() => {
    useObservatoryStore.setState({ mode, commands: [] });
    const { registerCommand } = useObservatoryStore.getState();
    registerCommand({
      id: "projects.open",
      label: "Open Projects",
      execute: run,
    });
    registerCommand({ id: "lab.open", label: "Open Lab", execute: vi.fn() });
    registerCommand({
      id: "shell.open-palette",
      label: "Open Command Palette",
      execute: vi.fn(),
    });
  });

afterEach(() => {
  cleanup();
  run.mockReset();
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

    expect(screen.getByRole("status").textContent).toBe("0 commands matched.");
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
});
