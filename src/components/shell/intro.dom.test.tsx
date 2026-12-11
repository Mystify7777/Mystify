// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { useObservatoryStore } from "@/state/use-observatory-store";

const skip = () =>
  screen.queryByRole("button", { name: "Skip startup animation" });

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  act(() => useObservatoryStore.setState({ mode: null, windows: [] }));
});

describe("intro", () => {
  it("can be skipped on the first visit and stays skipped", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);

    await user.click(skip()!);
    expect(skip()).toBeNull();

    cleanup();
    render(<ObservatoryShell />);
    expect(skip()).toBeNull();
  });

  it("can be skipped with Escape", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);

    await user.keyboard("{Escape}");

    expect(skip()).toBeNull();
  });

  it("plays the recruiter intro only once", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem("observatory.mode", "recruiter");
    render(<ObservatoryShell />);
    await user.click(skip()!);
    await user.click(screen.getByRole("button", { name: "Skip" }));

    act(() => useObservatoryStore.getState().setMode("explorer"));
    act(() => useObservatoryStore.getState().setMode("recruiter"));

    expect(screen.queryByLabelText("Recruiter mode boot sequence")).toBeNull();
  });
});
