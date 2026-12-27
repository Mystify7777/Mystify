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

describe("full screen offer", () => {
  const requestFullscreen = vi.fn(() => Promise.resolve());
  const offer = (enabled: boolean) => {
    Object.defineProperty(document, "fullscreenEnabled", {
      configurable: true,
      value: enabled,
    });
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: requestFullscreen,
    });
  };
  const prompt = () =>
    screen.queryByRole("button", { name: "Enter full screen" });
  const decline = () =>
    screen.queryByRole("button", { name: "Continue in normal view" });

  afterEach(() => {
    requestFullscreen.mockClear();
    Reflect.deleteProperty(document, "fullscreenEnabled");
  });

  it("asks first on a first visit, before the intro starts", () => {
    offer(true);
    visit({ mode: "recruiter" });

    expect(prompt()).not.toBeNull();
    expect(intro()).toBeNull();
    expect(document.activeElement).toBe(prompt());
  });

  it("goes full screen, then plays the intro, when accepted", async () => {
    const user = userEvent.setup();
    offer(true);
    visit({ mode: "recruiter" });

    await user.click(prompt()!);

    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(prompt()).toBeNull();
    expect(intro()).not.toBeNull();
  });

  it("plays the intro in the normal view when declined, or on Escape", async () => {
    const user = userEvent.setup();
    offer(true);
    visit({ mode: "recruiter" });
    await user.click(decline()!);
    expect(requestFullscreen).not.toHaveBeenCalled();
    expect(intro()).not.toBeNull();

    visit({ mode: "recruiter" });
    await user.keyboard("{Escape}");
    expect(requestFullscreen).not.toHaveBeenCalled();
    expect(intro()).not.toBeNull();
  });

  it("still plays the intro if the browser refuses full screen", async () => {
    const user = userEvent.setup();
    offer(true);
    requestFullscreen.mockImplementationOnce(() =>
      Promise.reject(new Error("denied")),
    );
    visit({ mode: "recruiter" });

    await user.click(prompt()!);

    expect(intro()).not.toBeNull();
  });

  it("does not ask when the browser cannot do it, or on a return visit", () => {
    offer(false);
    visit({ mode: "recruiter" });
    expect(prompt()).toBeNull();
    expect(intro()).not.toBeNull();

    offer(true);
    visit({ seen: BOTH, mode: "recruiter" });
    expect(prompt()).toBeNull();
    expect(intro()).toBeNull();
  });

  it("does not ask again when the intro is replayed from the palette", async () => {
    const user = userEvent.setup();
    offer(true);
    visit({ seen: BOTH, mode: "explorer" });

    await runCommand(user, /Replay Observatory intro/);

    expect(prompt()).toBeNull();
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
