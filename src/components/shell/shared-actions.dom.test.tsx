// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import type { CommandAction } from "@/components/shell/types";
import { DECLARED_GROUP } from "@/features/terminal/sky";
import { MODE_INTRO_KEYS } from "@/features/observatory-boot/boot-state";
import {
  isBuiltInCommand,
  runTerminalCommand,
} from "@/features/terminal/terminal-commands";
import { useObservatoryStore } from "@/state/use-observatory-store";

vi.mock("@/features/observatory-boot/boot-sequence", () => ({
  ObservatoryBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));

const reset = () =>
  act(() =>
    useObservatoryStore.setState({
      mode: "engineer",
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    }),
  );
const registered = () => useObservatoryStore.getState().commands;
const palette = () => screen.queryByRole("dialog", { name: "Command Palette" });

const openTerminal = async () => {
  window.localStorage.setItem("observatory.mode", "engineer");
  // Engineer's entrance has been seen, so nothing is playing at the start.
  window.localStorage.setItem(MODE_INTRO_KEYS.engineer, "1");
  reset();
  render(<ObservatoryShell />);
  const user = userEvent.setup();
  await user.click(
    within(screen.getByRole("navigation", { name: "Applications" })).getByRole(
      "button",
      { name: "Terminal" },
    ),
  );
  return user;
};
const type = (user: ReturnType<typeof userEvent.setup>, text: string) =>
  user.type(
    screen.getByRole("textbox", { name: "Terminal input" }),
    `${text}{Enter}`,
  );

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  reset();
});

describe("actions shared by the Palette and the Terminal", () => {
  it("runs one callback from either surface, and each surface can hide it", async () => {
    const user = await openTerminal();
    const execute = vi.fn();
    const shared: CommandAction = {
      id: "test.shared",
      label: "Shared test action",
      palette: false,
      terminal: {
        name: "shared",
        usage: "shared",
        description: "run the shared action",
      },
      execute,
    };
    act(() => useObservatoryStore.getState().registerCommand(shared));

    await type(user, "shared");
    expect(execute).toHaveBeenCalledOnce();

    // The same action, hidden from the Palette, is not listed there.
    await user.keyboard("{Control>}k{/Control}");
    await user.type(screen.getByRole("combobox"), "shared test");
    expect(
      screen.queryByRole("option", { name: /Shared test action/ }),
    ).toBeNull();

    // With the Palette allowed to list it, the Palette runs the very same one.
    act(() =>
      useObservatoryStore
        .getState()
        .registerCommand({ ...shared, palette: undefined }),
    );
    await user.click(
      screen.getByRole("option", { name: /Shared test action/ }),
    );
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("opens the Palette from the Terminal, though the Palette does not list it", async () => {
    const user = await openTerminal();
    expect(palette()).toBeNull();

    await type(user, "palette");
    expect(palette()).toBeTruthy();
    expect(
      screen.queryByRole("option", { name: /Open Command Palette/ }),
    ).toBeNull();
  });

  it("replays this mode's entrance, resets the intro skip, and opens Lab", async () => {
    const user = await openTerminal();
    window.localStorage.setItem("observatory.intro-seen", "1");

    await type(user, "reset-intro");
    expect(
      useObservatoryStore.getState().notifications.map((item) => item.message),
    ).toContain("Every intro will play on your next visit.");

    await type(user, "open lab");
    expect(
      useObservatoryStore
        .getState()
        .windows.some((item) => item.id === "lab" && item.isOpen),
    ).toBe(true);

    expect(document.querySelector('[data-mode-boot="engineer"]')).toBeNull();
    await user.click(
      within(
        screen.getByRole("navigation", { name: "Applications" }),
      ).getByRole("button", { name: "Terminal" }),
    );
    await type(user, "replay entrance");
    expect(
      document.querySelector('[data-mode-boot="engineer"]'),
    ).not.toBeNull();
  });

  it("keeps the retired Foundation window out of the Terminal and Palette", async () => {
    const user = await openTerminal();
    expect(registered().some((c) => c.id === "foundation.open")).toBe(false);
    await type(user, "open foundation");
    expect(
      screen.getByText(/no app or project called "foundation"/i),
    ).toBeTruthy();
    expect(
      useObservatoryStore.getState().windows.some((w) => w.id === "foundation"),
    ).toBe(false);
    await user.keyboard("{Control>}k{/Control}");
    await user.type(screen.getByRole("combobox"), "foundation");
    expect(
      screen.queryByRole("option", { name: /Open Foundation/i }),
    ).toBeNull();
  });

  it("opens a hosted project by id, as the Palette's live command does", async () => {
    const user = await openTerminal();
    const live = registered().filter((item) =>
      item.id.startsWith("live.open."),
    );
    expect(live.length).toBeGreaterThan(0);
    const projectId = live[0].id.slice("live.open.".length);

    await type(user, `live ${projectId}`);
    expect(
      useObservatoryStore
        .getState()
        .windows.some((item) => item.id === `live:${projectId}` && item.isOpen),
    ).toBe(true);
  });

  it("makes every declared action reachable by its own words, with no built-in clash", async () => {
    await openTerminal();
    const declared = registered().filter((item) => item.terminal);
    expect(declared.length).toBeGreaterThan(3);

    const actions = declared.map((item) => ({
      id: item.id,
      binding: item.terminal!,
    }));
    for (const { id, binding } of actions) {
      expect(isBuiltInCommand(binding.name)).toBe(false);
      const typed = [binding.name, binding.arguments?.[0]]
        .filter(Boolean)
        .join(" ");
      const result = runTerminalCommand(typed, {
        mode: binding.modes?.[0] ?? "engineer",
        actions,
      } as never);
      expect(result.execute, typed).toBe(id);
    }
  });

  it("leaves chaos switches to the Chaos Panel", async () => {
    await openTerminal();
    expect(
      registered().filter(
        (item) => item.id.startsWith("chaos.") && item.terminal,
      ),
    ).toEqual([]);
  });

  it("gives every declared action a place on the sky chart", async () => {
    await openTerminal();
    // Not the stand-in another test registered in this same store.
    const names = registered().flatMap((item) =>
      item.terminal && !item.id.startsWith("test.") ? [item.terminal.name] : [],
    );
    expect(names.length).toBeGreaterThan(3);
    for (const name of names) expect(DECLARED_GROUP[name], name).toBeTruthy();
  });
});

describe("shell-like Terminal commands in the running shell", () => {
  const mode = () => useObservatoryStore.getState().mode;
  const seen = () => {
    for (const key of Object.values(MODE_INTRO_KEYS)) {
      window.localStorage.setItem(key, "1");
    }
  };

  it("cd and switch use the shell's mode action, and the Terminal stays open", async () => {
    seen();
    const user = await openTerminal();

    await type(user, "cd recruiter");
    expect(mode()).toBe("recruiter");
    await type(user, "switch explorer");
    expect(mode()).toBe("explorer");
    await type(user, "cd engineer");
    expect(mode()).toBe("engineer");

    await type(user, "cd nowhere");
    expect(mode()).toBe("engineer");
    expect(
      useObservatoryStore
        .getState()
        .windows.some((item) => item.id === "terminal" && item.isOpen),
    ).toBe(true);
  });

  it("dir prints what ls prints", async () => {
    const user = await openTerminal();

    await type(user, "ls");
    await type(user, "dir");

    const text =
      screen.getByRole("log", { name: "Terminal output" }).textContent ?? "";
    const [, afterLs, afterDir] = text.split(/› (?:ls|dir)/);
    expect(afterLs.trim().length).toBeGreaterThan(0);
    expect(afterDir.trim()).toBe(afterLs.trim());
  });

  it("reverses a bare number instead of running the 42 joke", async () => {
    const user = await openTerminal();

    await type(user, "42");
    await type(user, "1000");

    const output = screen.getByRole("log", { name: "Terminal output" });
    expect(output.textContent).toContain("0001");
    expect(output.textContent).not.toContain("the answer. not the question.");
  });

  it("replays Recruiter's entrance from the Terminal, as the Palette's action does", async () => {
    seen();
    const user = await openTerminal();
    const action = registered().find(
      (item) => item.id === "shell.replay-recruiter-loader",
    );
    expect(action?.terminal?.modes).toEqual(["recruiter"]);

    // Not offered outside Recruiter.
    await type(user, "replay entrance");
    expect(document.querySelector('[data-mode-boot="recruiter"]')).toBeNull();

    await type(user, "cd recruiter");
    await type(user, "replay entrance");
    expect(
      document.querySelector(
        '[data-mode-boot="recruiter"], [data-recruiter-boot]',
      ),
    ).not.toBeNull();
  });
});
