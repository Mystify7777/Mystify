// @vitest-environment jsdom
import React, { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObservatoryBootSequence } from "@/features/observatory-boot/boot-sequence";

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("framer-motion")>()),
  useReducedMotion: () => motion.reduced,
}));

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("boot sequence hydration", () => {
  it("matches the server markup for a reduced-motion visitor", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const element = <ObservatoryBootSequence onComplete={() => {}} />;
    const container = document.body.appendChild(document.createElement("div"));
    motion.reduced = false; // the server cannot know the preference
    container.innerHTML = renderToString(element);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const recoverable = vi.fn();

    motion.reduced = true; // the first client render already does
    let root: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, element, {
        onRecoverableError: recoverable,
      });
    });

    expect(recoverable).not.toHaveBeenCalled();
    expect(
      errors.mock.calls.filter((call) => String(call[0]).includes("hydrat")),
    ).toEqual([]);
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  });
});
