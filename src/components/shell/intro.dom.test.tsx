// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import {
  INTRO_SEEN_KEY,
  RECRUITER_INTRO_SEEN_KEY,
} from "@/features/observatory-boot/boot-state";
import { useObservatoryStore } from "@/state/use-observatory-store";

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("framer-motion")>()),
  useReducedMotion: () => motion.reduced,
}));

const intro = () =>
  screen.queryByRole("button", { name: "Skip startup animation" });
const loader = () => document.querySelector('[data-mode-boot="recruiter"]');
const gateway = () =>
  screen.queryByRole("radiogroup", { name: "Observatory perspectives" });

function visit({
  seen = [],
  mode,
}: {
  seen?: [key: string, value: string][];
  mode?: "recruiter" | "explorer";
}) {
  window.localStorage.clear();
  if (mode) window.localStorage.setItem("observatory.mode", mode);
  for (const [key, value] of seen) window.localStorage.setItem(key, value);
  act(() => useObservatoryStore.setState({ mode: null, windows: [] }));
  cleanup();
  render(<ObservatoryShell />);
}

const BOTH: [string, string][] = [
  [INTRO_SEEN_KEY, "1"],
  [RECRUITER_INTRO_SEEN_KEY, "1"],
];

async function runCommand(
  user: ReturnType<typeof userEvent.setup>,
  label: RegExp,
) {
  await user.click(screen.getByRole("button", { name: "Commands" }));
  await user.click(screen.getByRole("option", { name: label }));
}

afterEach(() => {
  motion.reduced = false;
  cleanup();
  window.localStorage.clear();
  act(() => useObservatoryStore.setState({ mode: null, windows: [] }));
});

describe("return visits", () => {
  it("skips both intros when both are current", () => {
    visit({ seen: BOTH, mode: "recruiter" });

    expect(intro()).toBeNull();
    expect(loader()).toBeNull();
  });

  it("reaches the mode gateway without either intro", () => {
    visit({ seen: BOTH });

    expect(intro()).toBeNull();
    expect(loader()).toBeNull();
    expect(gateway()).not.toBeNull();
  });

  it("skips the Observatory intro but still shows the Recruiter loader", () => {
    visit({ seen: [[INTRO_SEEN_KEY, "1"]], mode: "recruiter" });

    expect(intro()).toBeNull();
    expect(loader()).not.toBeNull();
  });

  it("skips the Recruiter loader but still shows the Observatory intro", () => {
    visit({ seen: [[RECRUITER_INTRO_SEEN_KEY, "1"]], mode: "recruiter" });

    expect(intro()).not.toBeNull();
  });

  it("replays only the sequence whose stored version is out of date", async () => {
    const user = userEvent.setup();
    visit({
      seen: [
        [INTRO_SEEN_KEY, "0"],
        [RECRUITER_INTRO_SEEN_KEY, "1"],
      ],
      mode: "recruiter",
    });
    expect(intro()).not.toBeNull();
    await user.click(intro()!);
    expect(loader()).toBeNull();

    visit({
      seen: [
        [INTRO_SEEN_KEY, "1"],
        [RECRUITER_INTRO_SEEN_KEY, "0"],
      ],
      mode: "recruiter",
    });
    expect(intro()).toBeNull();
    expect(loader()).not.toBeNull();
  });
});

describe("first visit", () => {
  it("can skip both sequences, and Escape skips the Observatory intro", async () => {
    const user = userEvent.setup();
    visit({ mode: "recruiter" });
    await user.keyboard("{Escape}");
    expect(intro()).toBeNull();
    expect(loader()).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Skip" }));

    expect(loader()).toBeNull();
    expect(window.localStorage.getItem(INTRO_SEEN_KEY)).toBe("1");
    expect(window.localStorage.getItem(RECRUITER_INTRO_SEEN_KEY)).toBe("1");
  });

  it("does not replay the Recruiter loader after leaving and returning", () => {
    visit({ seen: BOTH, mode: "recruiter" });

    act(() => useObservatoryStore.getState().setMode("explorer"));
    act(() => useObservatoryStore.getState().setMode("recruiter"));

    expect(loader()).toBeNull();
  });

  it("finishes by itself, quickly, with reduced motion", async () => {
    motion.reduced = true;
    visit({ mode: "recruiter" });

    await waitFor(() => expect(intro()).toBeNull(), { timeout: 2_000 });
    await waitFor(() => expect(loader()).toBeNull(), { timeout: 3_000 });
  });
});

describe("first screen", () => {
  it("starts the intro without asking about full screen", () => {
    visit({ mode: "recruiter" });

    expect(
      screen.queryByRole("button", { name: "Enter full screen" }),
    ).toBeNull();
    expect(intro()).not.toBeNull();
  });
});

describe("palette commands", () => {
  it("replays the Observatory intro without touching the saved flag", async () => {
    const user = userEvent.setup();
    visit({ seen: BOTH, mode: "explorer" });

    await runCommand(user, /Replay Observatory intro/);

    expect(intro()).not.toBeNull();
    expect(window.localStorage.getItem(INTRO_SEEN_KEY)).toBe("1");

    // Leaving mid-replay does not bring the intro back on the next visit.
    visit({ seen: BOTH, mode: "explorer" });
    expect(intro()).toBeNull();
  });

  it("replays only the Recruiter loader, switching to Recruiter mode", async () => {
    const user = userEvent.setup();
    visit({ seen: BOTH, mode: "explorer" });

    await runCommand(user, /Replay Recruiter entrance/);

    expect(useObservatoryStore.getState().mode).toBe("recruiter");
    expect(loader()).not.toBeNull();
    expect(intro()).toBeNull();
  });

  it("resets the skip so both play again next visit", async () => {
    const user = userEvent.setup();
    visit({ seen: BOTH, mode: "explorer" });

    await runCommand(user, /Reset intro skip/);

    expect(window.localStorage.getItem(INTRO_SEEN_KEY)).toBeNull();
    expect(window.localStorage.getItem(RECRUITER_INTRO_SEEN_KEY)).toBeNull();
    expect(intro()).toBeNull(); // this visit carries on undisturbed

    visit({ seen: [], mode: "recruiter" });
    expect(intro()).not.toBeNull();
  });
});
