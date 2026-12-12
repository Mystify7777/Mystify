// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSessionLog } from "@/components/shell/session-log";
import { TerminalApp } from "@/features/terminal/terminal-app";
import { useObservatoryStore } from "@/state/use-observatory-store";

const open = vi.fn();
const mountApp = () =>
  render(<TerminalApp mode="engineer" intent={null} navigate={() => {}} />);
const input = () => screen.getByRole("textbox", { name: "Terminal input" });

afterEach(() => {
  cleanup();
  open.mockReset();
  act(() => {
    useSessionLog.setState({ entries: [] });
    useObservatoryStore.setState({ commands: [] });
  });
});

describe("TerminalApp in Explorer", () => {
  it("answers a hidden command in the signal voice, and keeps it out of help", async () => {
    const user = userEvent.setup();
    render(<TerminalApp mode="explorer" intent={null} navigate={() => {}} />);

    await user.type(input(), "trace{Enter}");
    expect(screen.getByRole("log").textContent).toMatch(
      /\d\d:\d\d:\d\d {2}\[entity\] {2}nothing to trace/,
    );

    await user.type(input(), "help{Enter}");
    expect(screen.getByRole("log").textContent).toContain(
      "not everything is listed.",
    );
    expect(screen.getByRole("log").textContent).not.toContain("engineer tools");
  });

  it("does not know Engineer's commands", async () => {
    const user = userEvent.setup();
    render(<TerminalApp mode="explorer" intent={null} navigate={() => {}} />);

    await user.type(input(), "storage{Enter}");

    expect(screen.getByText(/\[ERROR\] unknown command: storage/)).toBeTruthy();
  });
});

describe("TerminalApp", () => {
  it("opens with the recent session log and focus in the prompt", () => {
    act(() => useSessionLog.getState().record("Lab opened."));
    mountApp();

    expect(document.activeElement).toBe(input());
    expect(screen.getByRole("log").textContent).toMatch(
      /Recent session log:\s*\[\d\d:\d\d:\d\d\] Lab opened\./,
    );
  });

  it("runs commands, recalls them with the arrow keys, and clears", async () => {
    const user = userEvent.setup();
    mountApp();

    await user.type(input(), "status{Enter}");
    expect(screen.getByRole("log").textContent).toContain("mode");

    await user.keyboard("{ArrowUp}");
    expect((input() as HTMLInputElement).value).toBe("status");
    await user.keyboard("{ArrowDown}");
    expect((input() as HTMLInputElement).value).toBe("");

    await user.type(input(), "clear{Enter}");
    expect(screen.getByRole("log").textContent).toBe("");
  });

  it("opens things through the shell's registered commands", async () => {
    const user = userEvent.setup();
    act(() =>
      useObservatoryStore
        .getState()
        .registerCommand({ id: "lab.open", label: "Open Lab", execute: open }),
    );
    mountApp();

    await user.type(input(), "open lab{Enter}");

    expect(open).toHaveBeenCalledOnce();
  });

  it("runs Engineer's own readings against the real session", async () => {
    const user = userEvent.setup();
    mountApp();

    await user.type(input(), "history{Enter}");
    expect(screen.getByRole("log").textContent).toMatch(/1\s+history/);

    await user.type(input(), "registry{Enter}");
    expect(screen.getByRole("log").textContent).toMatch(/projects\s+\d+/);
  });

  it("shows failures as [ERROR] lines", async () => {
    const user = userEvent.setup();
    mountApp();

    await user.type(input(), "frobnicate{Enter}");

    expect(screen.getByText(/\[ERROR\] unknown command/)).toBeTruthy();
  });
});
