// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusBar } from "@/components/shell/status-bar";
import { useObservatoryStore } from "@/state/use-observatory-store";

const pill = () => screen.getByRole("button", { name: /Switch perspective$/ });
const panel = () =>
  screen.queryByRole("dialog", { name: "Switch perspective" });
const option = (name: RegExp) => within(panel()!).getByRole("button", { name });

beforeEach(() => {
  act(() => useObservatoryStore.setState({ mode: "recruiter" }));
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  act(() =>
    useObservatoryStore.setState({
      mode: null,
      activeWindowId: null,
      notifications: [],
    }),
  );
});

describe("StatusBar mode switch", () => {
  it("is hidden until a mode has been chosen", () => {
    act(() => useObservatoryStore.setState({ mode: null }));
    render(<StatusBar />);

    expect(screen.queryByRole("button", { name: /perspective/i })).toBeNull();
  });

  it("switches and persists the mode through the store", async () => {
    const user = userEvent.setup();
    render(<StatusBar />);

    await user.click(pill());
    expect(option(/Recruiter/).getAttribute("aria-pressed")).toBe("true");
    await user.click(option(/Engineer/));
    // Picking only selects; nothing changes until it is confirmed.
    expect(useObservatoryStore.getState().mode).toBe("recruiter");
    await user.click(screen.getByRole("button", { name: "Switch mode" }));

    expect(panel()).toBeNull();
    expect(useObservatoryStore.getState().mode).toBe("engineer");
    expect(window.localStorage.getItem("observatory.mode")).toBe("engineer");
    expect(pill().textContent).toContain("Engineer");
    expect(document.activeElement).toBe(pill());
  });

  it("closes on Escape without changing the mode", async () => {
    const user = userEvent.setup();
    render(<StatusBar />);

    await user.click(pill());
    await user.keyboard("{Escape}");

    expect(panel()).toBeNull();
    expect(useObservatoryStore.getState().mode).toBe("recruiter");
    expect(document.activeElement).toBe(pill());
  });
});

describe("StatusBar readout", () => {
  it("follows the active window", () => {
    render(<StatusBar />);
    expect(screen.getByText("Welcome, Observer.")).toBeTruthy();

    act(() => useObservatoryStore.setState({ activeWindowId: "projects" }));

    expect(screen.getByText("Reviewing my work.")).toBeTruthy();
  });

  it("answers a poke, but not in Engineer mode", async () => {
    const user = userEvent.setup();
    render(<StatusBar />);

    await user.click(screen.getByText("Welcome, Observer."));
    expect(screen.getByText(/don't poke me/)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /don't poke me/ }).dataset.pulse,
    ).toBe("true");

    act(() => useObservatoryStore.getState().setMode("engineer"));
    await user.click(screen.getByText("Switching perspective..."));
    expect(screen.queryByText(/poke/)).toBeNull();
  });

  it("says when there are no notifications", async () => {
    const user = userEvent.setup();
    render(<StatusBar />);

    await user.click(
      screen.getByRole("button", { name: "Notifications: none" }),
    );

    expect(
      within(
        screen.getByRole("region", { name: "Notifications panel" }),
      ).getByText("You're all clear."),
    ).toBeTruthy();
  });

  it("toggles the palette from the search button", async () => {
    const onTogglePalette = vi.fn();
    render(<StatusBar onTogglePalette={onTogglePalette} />);

    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(onTogglePalette).toHaveBeenCalledOnce();
  });
});
