// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProfileApp } from "@/features/profile/profile-app";
import { useObservatoryStore } from "@/state/use-observatory-store";

const renderProfile = (
  mode: "recruiter" | "explorer" | "engineer" = "recruiter",
) => {
  act(() => useObservatoryStore.setState({ mode }));
  return render(<ProfileApp mode={mode} intent={null} navigate={() => {}} />);
};
const immersive = () => screen.getByRole("button", { name: "Immersive" });
const story = () => screen.queryByRole("region", { name: "Journey story" });

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  act(() => useObservatoryStore.setState({ mode: null, commands: [] }));
});

describe("Recruiter's Immersive Profile", () => {
  it("starts as the quick, scannable page, with the option in the header", () => {
    renderProfile();

    expect(story()).toBeNull();
    expect(immersive().closest("header")).not.toBeNull();
    expect(document.querySelector("[data-immersive]")).toBeNull();
    // The concise sections are all there.
    expect(screen.getByRole("heading", { name: /Aryan/ })).toBeTruthy();
  });

  it("turns this window into the story, and keeps the visitor in Recruiter", async () => {
    const setMode = vi.spyOn(useObservatoryStore.getState(), "setMode");
    renderProfile();

    await userEvent.click(immersive());

    const region = screen.getByRole("region", { name: "Journey story" });
    expect(region.getAttribute("data-tone")).toBe("amber");
    expect(document.querySelectorAll("[data-chapter]")).toHaveLength(8);
    expect(screen.queryByRole("button", { name: "Immersive" })).toBeNull();
    // No mode change, and no separate experience.
    expect(setMode).not.toHaveBeenCalled();
    expect(useObservatoryStore.getState().mode).toBe("recruiter");
    expect(
      screen.queryByRole("button", { name: /Switch to Explorer/ }),
    ).toBeNull();
    // Focus goes to the story, so the keyboard can scroll it at once.
    expect(document.activeElement).toBe(region);
  });

  it("brings the page back with Back to profile, focus on the option", async () => {
    renderProfile();
    await userEvent.click(immersive());

    await userEvent.click(
      screen.getByRole("button", { name: "Back to profile" }),
    );

    expect(story()).toBeNull();
    expect(document.activeElement).toBe(immersive());
  });

  it("returns on Escape, without the window around it seeing the key", async () => {
    const outer = vi.fn();
    act(() => useObservatoryStore.setState({ mode: "recruiter" }));
    render(
      <div onKeyDown={outer}>
        <ProfileApp mode="recruiter" intent={null} navigate={() => {}} />
      </div>,
    );
    await userEvent.click(immersive());

    await userEvent.keyboard("{Escape}");

    expect(story()).toBeNull();
    expect(document.activeElement).toBe(immersive());
    expect(outer).not.toHaveBeenCalled();
  });

  it("keeps the story's sources and project actions", async () => {
    const open = vi.fn();
    renderProfile();
    act(() =>
      useObservatoryStore.getState().registerCommand({
        id: "projects.open.cybershield",
        label: "Open CyberShield",
        execute: open,
      }),
    );
    await userEvent.click(immersive());

    expect(document.querySelectorAll("[data-source]")).toHaveLength(33);
    await userEvent.click(
      screen.getByRole("button", { name: "Explore CyberShield" }),
    );
    expect(open).toHaveBeenCalledOnce();
  });

  it("is offered to Recruiter only", () => {
    renderProfile("explorer");
    expect(screen.queryByRole("button", { name: "Immersive" })).toBeNull();
    cleanup();
    renderProfile("engineer");
    expect(screen.queryByRole("button", { name: "Immersive" })).toBeNull();
  });

  it("leaves the story if the mode changes under it", async () => {
    const { rerender } = renderProfile();
    await userEvent.click(immersive());
    expect(story()).not.toBeNull();

    act(() => useObservatoryStore.setState({ mode: "explorer" }));
    rerender(<ProfileApp mode="explorer" intent={null} navigate={() => {}} />);

    expect(document.querySelector("[data-immersive]")).toBeNull();

    // Coming back to Recruiter starts on the page, not in the story.
    act(() => useObservatoryStore.setState({ mode: "recruiter" }));
    rerender(<ProfileApp mode="recruiter" intent={null} navigate={() => {}} />);
    expect(story()).toBeNull();
    expect(immersive()).toBeTruthy();
  });
});
