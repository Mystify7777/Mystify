// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import {
  INTRO_SEEN_KEY,
  MODE_INTRO_KEYS,
  RECRUITER_INTRO_SEEN_KEY,
} from "@/features/observatory-boot/boot-state";
import { useObservatoryStore } from "@/state/use-observatory-store";

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("framer-motion")>()),
  useReducedMotion: () => motion.reduced,
}));

type Entered = "recruiter" | "explorer" | "engineer";
const boot = (mode: Entered) =>
  document.querySelector(`[data-mode-boot="${mode}"]`);
// What the mode shows once its entrance is over.
const desktop = (mode: Entered) =>
  mode === "recruiter"
    ? document.querySelector("[data-module]")
    : screen.queryByRole("region", {
        name: mode === "explorer" ? "Explorer desktop" : "Engineer desktop",
      });
const skip = () => screen.queryByRole("button", { name: "Skip" });
const flag = (mode: Entered) =>
  window.localStorage.getItem(MODE_INTRO_KEYS[mode]);

/** Observatory intro already seen, so only the mode's own entrance is in play. */
function visit(mode: Entered, seen: Entered[] = []) {
  window.localStorage.clear();
  window.localStorage.setItem("observatory.mode", mode);
  window.localStorage.setItem(INTRO_SEEN_KEY, "1");
  window.localStorage.setItem(RECRUITER_INTRO_SEEN_KEY, "1");
  for (const item of seen)
    window.localStorage.setItem(MODE_INTRO_KEYS[item], "1");
  act(() => useObservatoryStore.setState({ mode: null, windows: [] }));
  cleanup();
  render(<ObservatoryShell />);
}

const command = async (
  user: ReturnType<typeof userEvent.setup>,
  label: RegExp,
) => {
  await user.click(screen.getByRole("button", { name: "Commands" }));
  await user.click(screen.getByRole("option", { name: label }));
};

afterEach(() => {
  motion.reduced = false;
  cleanup();
  window.localStorage.clear();
  act(() => useObservatoryStore.setState({ mode: null, windows: [] }));
});

describe.each(["explorer", "engineer"] as const)("%s entrance", (mode) => {
  it("plays on the first visit and holds the desktop back", () => {
    visit(mode);

    expect(boot(mode)).not.toBeNull();
    expect(desktop(mode)).toBeNull();
  });

  it("skips into the desktop with nothing opened for the visitor", async () => {
    const user = userEvent.setup();
    visit(mode);

    await user.click(skip()!);

    expect(boot(mode)).toBeNull();
    expect(desktop(mode)).not.toBeNull();
    expect(
      useObservatoryStore.getState().windows.filter((item) => item.isOpen),
    ).toEqual([]);
    expect(flag(mode)).toBe("1");
  });

  it("skips with Escape", async () => {
    const user = userEvent.setup();
    visit(mode);

    await user.keyboard("{Escape}");

    expect(desktop(mode)).not.toBeNull();
  });

  it("is skipped on a return visit", () => {
    visit(mode, [mode]);

    expect(boot(mode)).toBeNull();
    expect(desktop(mode)).not.toBeNull();
  });

  it("does not block the dock", () => {
    visit(mode);

    const dock = within(
      screen
        .getByRole("navigation", { name: "Applications" })
        .closest("[data-chrome-zone='bottom']") as HTMLElement,
    );
    expect(
      (dock.getByRole("button", { name: "Projects" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);
    expect(dock.getByRole("button", { name: "Commands" })).toBeTruthy();
  });

  it("does not play at all with reduced motion, and still counts as seen", () => {
    motion.reduced = true;
    visit(mode);

    expect(boot(mode)).toBeNull();
    expect(desktop(mode)).not.toBeNull();
    expect(flag(mode)).toBe("1");
  });
});

describe("the two entrances are independent", () => {
  it("seeing Explorer's does not skip Engineer's", () => {
    visit("engineer", ["explorer"]);

    expect(boot("engineer")).not.toBeNull();
  });
});

describe("palette commands", () => {
  it("replays one entrance in its mode without clearing the flag", async () => {
    const user = userEvent.setup();
    visit("explorer", ["explorer", "engineer"]);

    await command(user, /Replay Engineer entrance/);

    expect(useObservatoryStore.getState().mode).toBe("engineer");
    expect(boot("engineer")).not.toBeNull();
    expect(boot("explorer")).toBeNull();
    expect(flag("engineer")).toBe("1");
  });

  it("resets every intro so all play again next visit", async () => {
    const user = userEvent.setup();
    visit("explorer", ["explorer", "engineer"]);

    await command(user, /Reset intro skip/);

    expect(window.localStorage.getItem(INTRO_SEEN_KEY)).toBeNull();
    for (const key of Object.values(MODE_INTRO_KEYS))
      expect(window.localStorage.getItem(key)).toBeNull();
    expect(boot("explorer")).toBeNull(); // this visit carries on undisturbed
  });
});
