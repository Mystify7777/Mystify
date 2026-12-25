// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObservatoryGate } from "@/components/shell/observatory-gate";
import { RecoveryTerminal } from "@/features/terminal/recovery-terminal";
import {
  DELETED_HELP,
  DELETED_MESSAGE,
  SIMULATED_DELETION_KEY,
  clearSimulatedDeletion,
  isSimulatedDeletion,
  setSimulatedDeletion,
} from "@/features/terminal/simulated-deletion";

// The real shell is heavy and reads a lot of state. What matters here is only
// whether it is mounted, so it is replaced by a marker.
const mounted = vi.fn();
vi.mock("@/components/shell/observatory-shell", () => ({
  ObservatoryShell: () => {
    mounted();
    return <div data-testid="shell">Observatory</div>;
  },
}));

const input = () => screen.getByRole("textbox", { name: "Terminal input" });

afterEach(() => {
  cleanup();
  clearSimulatedDeletion();
  window.localStorage.clear();
  mounted.mockReset();
});

describe("the recovery terminal", () => {
  it("opens on the exact message and holds nothing but a Terminal", () => {
    render(<RecoveryTerminal />);

    expect(screen.getByRole("log").textContent).toBe(DELETED_MESSAGE);
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.activeElement).toBe(input());
  });

  it("answers help with only the recovery message", async () => {
    const user = userEvent.setup();
    render(<RecoveryTerminal />);

    await user.type(input(), "help{Enter}");

    const text = screen.getByRole("log").textContent ?? "";
    expect(text).toBe(`${DELETED_MESSAGE}› help${DELETED_HELP}`);
  });

  it("does not run normal commands, nor the one that deleted it", async () => {
    const user = userEvent.setup();
    render(<RecoveryTerminal />);

    for (const typed of ["status", "projects", "open profile", "sudo rm -rf"])
      await user.type(input(), `${typed}{Enter}`);

    const lines = screen.getAllByText(/^Unavailable/);
    expect(lines).toHaveLength(4);
    expect(screen.getByRole("log").textContent).not.toMatch(/unknown command/);
  });
});

describe("the gate", () => {
  it("never mounts the shell while the flag is set, including on first load", () => {
    setSimulatedDeletion();
    render(<ObservatoryGate />);

    expect(mounted).not.toHaveBeenCalled();
    expect(screen.queryByTestId("shell")).toBeNull();
    expect(screen.getByRole("log").textContent).toBe(DELETED_MESSAGE);
  });

  it("mounts the shell when nothing is deleted", () => {
    render(<ObservatoryGate />);
    expect(screen.getByTestId("shell")).toBeTruthy();
  });

  it("regret-reset lowers the flag and brings the shell back, keeping everything else", async () => {
    window.localStorage.setItem("observatory.mode", "engineer");
    window.localStorage.setItem("observatory.motion", "reduced");
    window.localStorage.setItem("mystify-observatory:visits", "4");
    window.localStorage.setItem("mystify-observatory:intro-seen", "1");
    setSimulatedDeletion();
    const user = userEvent.setup();
    render(<ObservatoryGate />);

    await user.type(input(), "regret-reset{Enter}");

    expect(screen.getByTestId("shell")).toBeTruthy();
    expect(isSimulatedDeletion()).toBe(false);
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBeNull();
    expect(window.localStorage.getItem("observatory.mode")).toBe("engineer");
    expect(window.localStorage.getItem("observatory.motion")).toBe("reduced");
    expect(window.localStorage.getItem("mystify-observatory:visits")).toBe("4");
    expect(window.localStorage.getItem("mystify-observatory:intro-seen")).toBe(
      "1",
    );
  });

  it("follows the flag when another tab deletes or restores", () => {
    render(<ObservatoryGate />);
    expect(screen.getByTestId("shell")).toBeTruthy();

    act(() => {
      window.localStorage.setItem(SIMULATED_DELETION_KEY, "1");
      window.dispatchEvent(
        new StorageEvent("storage", { key: SIMULATED_DELETION_KEY }),
      );
    });
    expect(screen.queryByTestId("shell")).toBeNull();
    expect(screen.getByRole("log").textContent).toBe(DELETED_MESSAGE);

    act(() => {
      window.localStorage.removeItem(SIMULATED_DELETION_KEY);
      window.dispatchEvent(
        new StorageEvent("storage", { key: SIMULATED_DELETION_KEY }),
      );
    });
    expect(screen.getByTestId("shell")).toBeTruthy();
  });

  it("stays deleted across a reload and a closed-and-reopened tab (the flag is saved, not in memory)", () => {
    setSimulatedDeletion();
    cleanup();
    // A fresh page has no module memory; only the saved flag remains.
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBe("1");
    render(<ObservatoryGate />);
    expect(screen.queryByTestId("shell")).toBeNull();
  });
});
