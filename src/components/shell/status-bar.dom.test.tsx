// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MODE_ORDER } from "@/components/modes/mode-gateway";
import { StatusBar } from "@/components/shell/status-bar";
import { useObservatoryStore } from "@/state/use-observatory-store";

const modeSwitch = () =>
  screen.getByRole<HTMLSelectElement>("combobox", { name: "Perspective" });

beforeEach(() => {
  act(() => useObservatoryStore.setState({ mode: "recruiter" }));
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  act(() => useObservatoryStore.setState({ mode: null }));
});

describe("StatusBar mode switch", () => {
  it("is hidden until a mode has been chosen", () => {
    act(() => useObservatoryStore.setState({ mode: null }));
    render(<StatusBar />);

    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("banner").textContent).toContain("OBSERVATORY");
  });

  it("offers every mode and shows the current one", () => {
    render(<StatusBar />);

    expect(modeSwitch().value).toBe("recruiter");
    expect(Array.from(modeSwitch().options, (option) => option.value)).toEqual([
      ...MODE_ORDER,
    ]);
  });

  it("updates and persists the mode through the store", async () => {
    const user = userEvent.setup();
    render(<StatusBar />);

    for (const mode of ["engineer", "explorer", "recruiter"] as const) {
      await user.selectOptions(modeSwitch(), mode);

      expect(useObservatoryStore.getState().mode).toBe(mode);
      expect(window.localStorage.getItem("observatory.mode")).toBe(mode);
      expect(modeSwitch().value).toBe(mode);
    }
  });

  it("follows mode changes made elsewhere", () => {
    render(<StatusBar />);

    act(() => useObservatoryStore.getState().setMode("explorer"));

    expect(modeSwitch().value).toBe("explorer");
  });

  it("shows the stored preference once the store hydrates", () => {
    act(() => useObservatoryStore.setState({ mode: null }));
    window.localStorage.setItem("observatory.mode", "engineer");
    render(<StatusBar />);

    act(() => useObservatoryStore.getState().hydrateMode());

    expect(modeSwitch().value).toBe("engineer");
  });

  it("is reachable with the keyboard", async () => {
    const user = userEvent.setup();
    render(<StatusBar />);

    await user.tab();

    expect(document.activeElement).toBe(modeSwitch());
  });
});
