// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { returnToEntry } from "@/components/shell/return-to-entry";
import { useSessionLog } from "@/components/shell/session-log";
import {
  COMMAND_RECENTS_KEY,
  loadRecents,
} from "@/components/shell/command-recents";
import { VISITOR_STORAGE_KEYS } from "@/components/shell/visitor-data";
import { useObservatoryStore } from "@/state/use-observatory-store";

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
// A real full-page load would end the test; record the call instead.
vi.mock("@/components/shell/return-to-entry", () => ({
  returnToEntry: vi.fn(),
}));

const store = () => useObservatoryStore.getState();

/** A visitor part-way through using the site, plus data that is not theirs to lose. */
function seedReturningVisitor() {
  window.localStorage.setItem("observatory.mode", "recruiter");
  window.localStorage.setItem("observatory.motion", "reduced");
  window.localStorage.setItem("observatory.quickAccess", '{"dismissed":true}');
  window.localStorage.setItem("mystify-observatory:intro-seen", "1");
  window.localStorage.setItem("mystify-observatory:recruiter-intro-seen", "1");
  window.localStorage.setItem("mystify-observatory:explorer-intro-seen", "1");
  window.localStorage.setItem("mystify-observatory:engineer-intro-seen", "1");
  window.localStorage.setItem("mystify-observatory:visits", "4");
  window.localStorage.setItem(
    COMMAND_RECENTS_KEY,
    JSON.stringify({ recruiter: [{ id: "projects.open", at: 1 }] }),
  );
  window.sessionStorage.setItem("mystify-observatory:visit-counted", "1");
  // Not the visitor's Observatory state:
  window.localStorage.setItem("unrelated-site-pref", "keep");
  window.localStorage.setItem("observatory.someConfig", "keep");
}

const snapshot = () => ({
  local: Object.fromEntries(
    Object.keys(window.localStorage).map((k) => [
      k,
      window.localStorage.getItem(k),
    ]),
  ),
  session: Object.fromEntries(
    Object.keys(window.sessionStorage).map((k) => [
      k,
      window.sessionStorage.getItem(k),
    ]),
  ),
});

/**
 * Choosing a command from the palette records it under Recent, which is the
 * palette's intended behaviour. That write is not a reset, so comparisons
 * that mean "nothing was reset" leave this one key out.
 */
const withoutRecents = (snap: ReturnType<typeof snapshot>) => ({
  ...snap,
  local: Object.fromEntries(
    Object.entries(snap.local).filter(([key]) => key !== COMMAND_RECENTS_KEY),
  ),
});

const recentIds = (mode: "recruiter" | "explorer" | "engineer" = "recruiter") =>
  loadRecents(mode).map((entry) => entry.id);

function start() {
  seedReturningVisitor();
  act(() => useObservatoryStore.getState().hydrateMode());
  render(<ObservatoryShell />);
  return userEvent.setup();
}

async function chooseResetFromPalette(
  user: ReturnType<typeof userEvent.setup>,
  query = "Reset Observatory",
) {
  await user.keyboard("{Control>}k{/Control}");
  const palette = screen.getByRole("dialog", { name: /Command Palette/i });
  await user.type(within(palette).getByRole("combobox"), query);
  const option = within(palette)
    .getAllByRole("option")
    .find((item) => /Reset Observatory/.test(item.textContent ?? ""));
  expect(option, `"${query}" should find Reset Observatory`).toBeTruthy();
  await user.click(option!);
}

const confirmation = () =>
  screen.queryByRole("dialog", { name: "Reset Observatory?" });

beforeEach(() => {
  vi.mocked(returnToEntry).mockClear();
  window.localStorage.clear();
  window.sessionStorage.clear();
  act(() =>
    useObservatoryStore.setState({
      mode: null,
      windows: [],
      notifications: [],
      activeWindowId: null,
      nextZIndex: 1,
    }),
  );
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  act(() => useSessionLog.getState().clear());
});

describe("Reset Observatory: the command", () => {
  it("is in the command system, by name", async () => {
    start();
    await screen.findByRole("navigation", { name: "Applications" });

    expect(
      store().commands.find((c) => c.id === "shell.reset-observatory")?.label,
    ).toBe("Reset Observatory");
  });

  it.each([
    "Reset Observatory",
    "forget",
    "start over",
    "first visit",
    "preferences",
  ])("is found by searching %j", async (query) => {
    const user = start();
    await screen.findByRole("navigation", { name: "Applications" });

    await chooseResetFromPalette(user, query);

    expect(confirmation()).not.toBeNull();
  });

  it("only asks: choosing it from the palette does not execute the reset", async () => {
    const user = start();
    await screen.findByRole("navigation", { name: "Applications" });
    const before = snapshot();

    await chooseResetFromPalette(user);

    expect(confirmation()).not.toBeNull();
    // The one expected change: the palette records the choice under Recent.
    expect(recentIds()).toEqual(["shell.reset-observatory", "projects.open"]);
    // Everything else, in storage and in memory, is as it was.
    expect(withoutRecents(snapshot())).toEqual(withoutRecents(before));
    expect(store().mode).toBe("recruiter");
    expect(returnToEntry).not.toHaveBeenCalled();
  });
});

describe("Reset Observatory: the confirmation", () => {
  it("explains what is forgotten, that it cannot be undone, and what is not touched", async () => {
    const user = start();
    await screen.findByRole("navigation", { name: "Applications" });

    await chooseResetFromPalette(user);

    const dialog = within(confirmation()!);
    expect(dialog.getByText(/cannot be undone/i)).toBeTruthy();
    const forgotten = within(
      dialog.getByRole("list", { name: "What will be forgotten" }),
    );
    expect(forgotten.getAllByRole("listitem").length).toBeGreaterThanOrEqual(5);
    expect(forgotten.getByText(/perspective you chose/i)).toBeTruthy();
    expect(dialog.getByText(/portfolio itself, other sites/i)).toBeTruthy();
  });

  it("puts focus on Cancel, so a stray Enter cannot reset anything", async () => {
    const user = start();
    await screen.findByRole("navigation", { name: "Applications" });

    await chooseResetFromPalette(user);
    const before = snapshot(); // dialog open: the recents write is already in
    expect(document.activeElement).toBe(
      within(confirmation()!).getByRole("button", { name: "Cancel" }),
    );
    await user.keyboard("{Enter}");

    expect(confirmation()).toBeNull();
    expect(snapshot()).toEqual(before);
    expect(returnToEntry).not.toHaveBeenCalled();
  });

  it("Cancel leaves all state untouched: storage, mode and windows", async () => {
    const user = start();
    await user.click(
      (
        await screen.findByRole("navigation", { name: "Applications" })
      ).querySelector("button[aria-label='Projects'], button") as HTMLElement,
    );

    await chooseResetFromPalette(user);
    const before = snapshot(); // dialog open: the recents write is already in
    const windowsBefore = store().windows.map((w) => w.id);
    await user.click(
      within(confirmation()!).getByRole("button", { name: "Cancel" }),
    );

    expect(confirmation()).toBeNull();
    expect(snapshot()).toEqual(before);
    expect(store().mode).toBe("recruiter");
    expect(store().windows.map((w) => w.id)).toEqual(windowsBefore);
    // Cancelling forgets nothing, command history included.
    expect(recentIds()).toEqual(["shell.reset-observatory", "projects.open"]);
    expect(returnToEntry).not.toHaveBeenCalled();
  });

  it("Escape cancels in the same way", async () => {
    const user = start();
    await screen.findByRole("navigation", { name: "Applications" });

    await chooseResetFromPalette(user);
    const before = snapshot(); // dialog open: the recents write is already in
    await user.keyboard("{Escape}");

    expect(confirmation()).toBeNull();
    expect(snapshot()).toEqual(before);
    expect(returnToEntry).not.toHaveBeenCalled();
  });
});

describe("Reset Observatory: confirming", () => {
  it("clears the command history: the stored list and its in-memory copy", async () => {
    const user = start();
    await screen.findByRole("navigation", { name: "Applications" });
    // A returning visitor's earlier history is there, and choosing the
    // command adds to it, before anything has been confirmed.
    await chooseResetFromPalette(user);
    expect(
      JSON.parse(
        window.localStorage.getItem(COMMAND_RECENTS_KEY)!,
      ).recruiter.map((entry: { id: string }) => entry.id),
    ).toEqual(["shell.reset-observatory", "projects.open"]);
    expect(recentIds()).toHaveLength(2);

    await user.click(
      within(confirmation()!).getByRole("button", {
        name: "Reset Observatory",
      }),
    );

    expect(window.localStorage.getItem(COMMAND_RECENTS_KEY)).toBeNull();
    for (const mode of ["recruiter", "explorer", "engineer"] as const) {
      expect(recentIds(mode), mode).toEqual([]);
    }
    expect(returnToEntry).toHaveBeenCalledTimes(1);
  });

  it("clears every owned key, in memory too, then returns to the entry once", async () => {
    const user = start();
    await screen.findByRole("navigation", { name: "Applications" });
    act(() =>
      store().addNotification({
        id: "n",
        message: "hi",
        createdAt: Date.now(),
      }),
    );
    act(() =>
      store().openWindow({
        id: "projects",
        title: "Projects",
        appId: "projects",
      }),
    );

    await chooseResetFromPalette(user);
    await user.click(
      within(confirmation()!).getByRole("button", {
        name: "Reset Observatory",
      }),
    );

    for (const { key, area } of VISITOR_STORAGE_KEYS) {
      const area_ =
        area === "local" ? window.localStorage : window.sessionStorage;
      expect(area_.getItem(key), key).toBeNull();
    }
    expect(store().mode).toBeNull();
    expect(store().windows).toEqual([]);
    expect(store().notifications).toEqual([]);
    expect(returnToEntry).toHaveBeenCalledTimes(1);
    expect(confirmation()).toBeNull();
  });

  it("does not touch data that is not the visitor's: other keys, look-alikes, core commands", async () => {
    const user = start();
    await screen.findByRole("navigation", { name: "Applications" });

    await chooseResetFromPalette(user);
    await user.click(
      within(confirmation()!).getByRole("button", {
        name: "Reset Observatory",
      }),
    );

    expect(window.localStorage.getItem("unrelated-site-pref")).toBe("keep");
    expect(window.localStorage.getItem("observatory.someConfig")).toBe("keep");
    // The reset never clears registered commands. Mode-specific ones (live
    // project windows, Quick Access) leave by themselves once the mode is
    // cleared; the rest of the command system is intact.
    const ids = store().commands.map((c) => c.id);
    for (const id of [
      "shell.reset-observatory",
      "shell.open-palette",
      "shell.replay-intro",
      "projects.open",
    ]) {
      expect(ids, id).toContain(id);
    }
  });
});

describe("nothing resets the Observatory except the visitor's confirmation", () => {
  it("leaves state alone through mode switches, window changes, and a remount", async () => {
    const user = start();
    await user.click(
      (
        await screen.findByRole("navigation", { name: "Applications" })
      ).querySelector("button") as HTMLElement,
    );

    act(() => store().setMode("explorer"));
    act(() => store().setMode("recruiter"));
    act(() => store().closeWindow("projects"));
    cleanup();
    render(<ObservatoryShell />);

    // The same visitor's other choices are all still there.
    for (const key of [
      "observatory.motion",
      "observatory.quickAccess",
      "mystify-observatory:intro-seen",
      "mystify-observatory:visits",
    ]) {
      expect(window.localStorage.getItem(key), key).not.toBeNull();
    }
    expect(returnToEntry).not.toHaveBeenCalled();
  });
});
