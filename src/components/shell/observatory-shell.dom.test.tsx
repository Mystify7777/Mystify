// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { useObservatoryStore } from "@/state/use-observatory-store";

// Boot animations are timing, not behavior under test here: complete instantly.
vi.mock("@/features/observatory-boot/boot-sequence", () => ({
  ObservatoryBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));
vi.mock("@/features/recruiter/boot-sequence", () => ({
  RecruiterBootSequence: ({ onComplete }: { onComplete: () => void }) => {
    React.useEffect(() => onComplete(), [onComplete]);
    return null;
  },
}));

const resetStore = () =>
  act(() =>
    useObservatoryStore.setState({
      mode: "recruiter",
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
    }),
  );

beforeEach(() => {
  window.sessionStorage.setItem("observatory.mode", "recruiter");
  resetStore();
});
afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  resetStore();
});

const projectsWindow = () => screen.queryByRole("region", { name: "Projects" });

describe("shell owns project opening", () => {
  it("opens no Projects window until a project is requested", async () => {
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });

    expect(projectsWindow()).toBeNull();
  });

  it("opens the shared Projects App on the requested flagship", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);

    await user.click(
      await screen.findByRole("button", { name: "View Project: CyberShield" }),
    );

    const win = projectsWindow()!;
    expect(win).not.toBeNull();
    expect(win.querySelector("article")!.getAttribute("data-project")).toBe(
      "cybershield",
    );
    expect(
      within(win).getByRole("heading", {
        level: 2,
        name: "Why should I trust this conclusion?",
      }),
    ).toBeTruthy();
  });

  it("reuses one Projects window for every request instead of opening another", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);

    await user.click(
      await screen.findByRole("button", { name: "View Project: CyberShield" }),
    );
    await user.click(
      screen.getByRole("button", { name: "View Project: HaloTask Pro" }),
    );

    expect(screen.getAllByRole("region", { name: "Projects" })).toHaveLength(1);
    expect(
      projectsWindow()!.querySelector("article")!.getAttribute("data-project"),
    ).toBe("halotask");
    expect(
      useObservatoryStore.getState().windows.filter((w) => w.id === "projects"),
    ).toHaveLength(1);
  });

  it("shows Mystify through the same renderer as every other project", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);

    await user.click(
      await screen.findByRole("button", {
        name: "View Project: Mystify Observatory",
      }),
    );

    const article = projectsWindow()!.querySelector("article")!;
    expect(article.getAttribute("data-project")).toBe("mystify");
    expect(article.querySelector('[data-layer="architecture"]')).not.toBeNull();
  });

  it("renders at the depth of the active mode", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);
    await user.click(
      await screen.findByRole("button", { name: "View Project: CyberShield" }),
    );

    expect(
      projectsWindow()!.querySelector("article")!.getAttribute("data-mode"),
    ).toBe("recruiter");
  });

  it("can be closed and reopened on a different project", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);
    await user.click(
      await screen.findByRole("button", { name: "View Project: CyberShield" }),
    );

    await user.click(screen.getByRole("button", { name: "Close Projects" }));
    expect(projectsWindow()).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "View Project: HaloTask Pro" }),
    );
    expect(
      projectsWindow()!.querySelector("article")!.getAttribute("data-project"),
    ).toBe("halotask");
  });
});
