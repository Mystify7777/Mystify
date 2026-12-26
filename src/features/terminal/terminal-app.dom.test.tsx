// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSessionLog } from "@/components/shell/session-log";
import { TerminalApp } from "@/features/terminal/terminal-app";
import {
  DELETED_MESSAGE,
  SIMULATED_DELETION_KEY,
  clearSimulatedDeletion,
} from "@/features/terminal/simulated-deletion";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

const open = vi.fn();
// The Terminal reads the shell's mode each time a command runs, so a test sets
// the store as well as the prop the window was opened with.
const mountApp = (mode: ObservatoryMode = "engineer") => {
  act(() => useObservatoryStore.setState({ mode }));
  return render(<TerminalApp mode={mode} intent={null} navigate={() => {}} />);
};
const input = () => screen.getByRole("textbox", { name: "Terminal input" });

afterEach(() => {
  cleanup();
  open.mockReset();
  act(() => {
    useSessionLog.setState({ entries: [] });
    useObservatoryStore.setState({ commands: [], mode: null });
  });
});

describe("TerminalApp in Explorer", () => {
  it("answers a hidden command in the signal voice, and keeps it out of help", async () => {
    const user = userEvent.setup();
    mountApp("explorer");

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
    mountApp("explorer");

    await user.type(input(), "storage{Enter}");

    expect(screen.getByText(/\[ERROR\] unknown command: storage/)).toBeTruthy();
  });
});

describe("the sky in the Terminal", () => {
  it("is found by reading help to the end, then lights up as commands are tried", async () => {
    const user = userEvent.setup();
    mountApp("explorer");

    await user.type(input(), "help{Enter}");
    expect(screen.getByRole("log").textContent).toContain(
      "not everything is listed. look up.",
    );

    await user.type(input(), "look up{Enter}");
    expect(screen.getByRole("log").textContent).toContain("0 of 5 lit");

    await user.type(input(), "hello{Enter}");
    await user.type(input(), "sky chatter{Enter}");
    expect(screen.getByRole("log").textContent).toMatch(
      /1 of 5 lit[\s\S]*hello {2}·/,
    );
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

describe("TerminalApp in Recruiter", () => {
  it("opens short, without the session log, and lists search", async () => {
    const user = userEvent.setup();
    act(() => useSessionLog.getState().record("Lab opened."));
    mountApp("recruiter");

    expect(screen.getByRole("log").textContent).not.toContain("session log");
    await user.type(input(), "help{Enter}");
    const text = screen.getByRole("log").textContent ?? "";
    expect(text).toContain("search <term>");
    expect(text).not.toMatch(/\b(status|history|windows)\b/);
  });

  it("answers search and a curated project list", async () => {
    const user = userEvent.setup();
    mountApp("recruiter");

    await user.type(input(), "projects{Enter}");
    expect(screen.getByRole("log").textContent).toContain(
      "featured work. search <term> finds the rest.",
    );
    await user.type(input(), "search offline{Enter}");
    expect(screen.getByRole("log").textContent).toContain("halotask");
  });

  it("will not run a command typed from another mode's tier", async () => {
    const user = userEvent.setup();
    mountApp("recruiter");

    for (const name of ["status", "windows", "log", "history"]) {
      await user.type(input(), `${name}{Enter}`);
    }
    expect(screen.getAllByText(/\[ERROR\] unknown command/)).toHaveLength(4);
  });
});

describe("switching modes with the Terminal open", () => {
  it("keeps the window and its output, and applies the new mode's commands", async () => {
    const user = userEvent.setup();
    mountApp("engineer");

    await user.type(input(), "windows{Enter}");
    const before = screen.getByRole("log").textContent;
    expect(before).toContain("› windows");

    act(() => useObservatoryStore.setState({ mode: "recruiter" }));
    await user.type(input(), "windows{Enter}");

    const after = screen.getByRole("log").textContent ?? "";
    // What was already printed stays; the same words are now unknown.
    expect(after.startsWith(before ?? "")).toBe(true);
    expect(screen.getByText(/\[ERROR\] unknown command: windows/)).toBeTruthy();

    act(() => useObservatoryStore.setState({ mode: "engineer" }));
    await user.type(input(), "windows{Enter}");
    expect(screen.getAllByText(/\[ERROR\] unknown command/)).toHaveLength(1);
  });
});

describe("the sudo rm -rf easter egg", () => {
  const motion = (reduced: boolean) => {
    window.matchMedia = ((query: string) => ({
      matches: reduced && query.includes("reduce"),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
  };

  afterEach(() => {
    vi.useRealTimers();
    clearSimulatedDeletion();
    window.localStorage.clear();
  });

  it("with reduced motion, prints everything at once and goes straight to deleted", async () => {
    motion(true);
    const user = userEvent.setup();
    mountApp("engineer");

    await user.type(input(), "sudo rm -rf{Enter}");

    expect(screen.getByRole("log").textContent).toContain(DELETED_MESSAGE);
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBe("1");
  });

  it("plays line by line, then sets the flag after a pause", () => {
    vi.useFakeTimers();
    motion(false);
    mountApp("engineer");
    act(() => {
      fireEvent.change(input(), { target: { value: "sudo rm -rf" } });
      fireEvent.submit(input().closest("form") as HTMLFormElement);
    });

    expect(screen.getByRole("log").textContent).not.toContain(DELETED_MESSAGE);
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBeNull();

    act(() => vi.advanceTimersByTime(120 * 6));
    expect(screen.getByRole("log").textContent).toContain("removed");
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBeNull();

    act(() => vi.advanceTimersByTime(120 * 20 + 1000));
    expect(screen.getByRole("log").textContent).toContain(DELETED_MESSAGE);
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBe("1");
  });

  it("Escape skips to the end, and the input is never disabled", () => {
    vi.useFakeTimers();
    motion(false);
    mountApp("engineer");
    act(() => {
      fireEvent.change(input(), { target: { value: "sudo rm -rf" } });
      fireEvent.submit(input().closest("form") as HTMLFormElement);
    });

    expect((input() as HTMLInputElement).disabled).toBe(false);
    act(() => {
      fireEvent.keyDown(input(), { key: "Escape" });
    });

    expect(screen.getByRole("log").textContent).toContain(DELETED_MESSAGE);
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBe("1");
  });

  it("closing the Terminal mid-way cancels it and deletes nothing", () => {
    vi.useFakeTimers();
    motion(false);
    const view = mountApp("engineer");
    act(() => {
      fireEvent.change(input(), { target: { value: "sudo rm -rf" } });
      fireEvent.submit(input().closest("form") as HTMLFormElement);
    });
    view.unmount();

    act(() => vi.advanceTimersByTime(10_000));
    expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBeNull();
  });

  it("leaves help alone and ignores look-alikes, in every mode", async () => {
    motion(true);
    const user = userEvent.setup();
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      mountApp(mode);
      await user.type(input(), "help{Enter}");
      await user.type(input(), "sudo rm -rf ~{Enter}");
      await user.type(input(), "rm -rf{Enter}");
      const text = screen.getByRole("log").textContent ?? "";
      expect(text).toContain("› sudo rm -rf ~");
      expect(text).not.toContain(DELETED_MESSAGE);
      expect(text).not.toContain("removed '/observatory");
      expect(window.localStorage.getItem(SIMULATED_DELETION_KEY)).toBeNull();
      cleanup();
    }
  });
});

describe("TerminalApp: cd and switch", () => {
  const mode = () => useObservatoryStore.getState().mode;
  const run = async (user: ReturnType<typeof userEvent.setup>, line: string) =>
    user.type(input(), `${line}{Enter}`);

  it.each(["cd", "switch"])(
    "%s changes the shell's own mode, to each of the three",
    async (word) => {
      const user = userEvent.setup();
      mountApp("engineer");

      for (const target of ["recruiter", "explorer", "engineer"] as const) {
        await run(user, `${word} ${target}`);
        expect(mode()).toBe(target);
      }
    },
  );

  it("applies the new mode to the very next line, without reopening the window", async () => {
    const user = userEvent.setup();
    mountApp("engineer");

    await run(user, "cd recruiter");
    expect(mode()).toBe("recruiter");
    await run(user, "windows");
    expect(screen.getByText(/\[ERROR\] unknown command: windows/)).toBeTruthy();

    await run(user, "switch engineer");
    await run(user, "windows");
    expect(screen.getAllByText(/\[ERROR\] unknown command/)).toHaveLength(1);
  });

  it("leaves the mode alone for a missing, unknown or doubled argument", async () => {
    const user = userEvent.setup();
    mountApp("explorer");

    for (const line of [
      "cd",
      "switch",
      "cd nowhere",
      "cd ..",
      "switch engineer now",
    ]) {
      await run(user, line);
      expect(mode(), line).toBe("explorer");
    }
    expect(screen.getAllByText(/usage: cd <mode>/)).toHaveLength(5);
  });

  it("says so when already there, and changes nothing", async () => {
    const user = userEvent.setup();
    mountApp("explorer");

    await run(user, "cd explorer");
    expect(mode()).toBe("explorer");
    expect(screen.getByText("already in explorer mode.")).toBeTruthy();
  });

  it("reverses a bare number and keeps its zeros", async () => {
    const user = userEvent.setup();
    mountApp("recruiter");

    await run(user, "1000");
    await run(user, "42");

    const text = screen.getByRole("log").textContent ?? "";
    expect(text).toContain("0001");
    expect(text).toContain("24");
    expect(text).not.toContain("the answer. not the question.");
  });
});
