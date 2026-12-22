// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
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

const reset = () =>
  act(() =>
    useObservatoryStore.setState({
      mode: "recruiter",
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
    }),
  );

beforeEach(() => {
  window.localStorage.setItem("observatory.mode", "recruiter");
  reset();
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  reset();
});

describe("recruiter dashboard actions", () => {
  it.each([
    [/Open profile/, "Profile"],
    [/Explore projects/, "Projects"],
    [/View Project: CyberShield/, "Projects"],
    [/Start conversation →|^Start conversation$/, "Contact"],
  ])(
    "%s opens the %s window by keyboard and returns focus on close",
    async (name, title) => {
      const user = userEvent.setup();
      render(<ObservatoryShell />);
      // The status bar also opens the profile, so look on the dashboard only.
      const control = within(
        document.querySelector<HTMLElement>("[data-module]")!.parentElement!,
      ).getByRole("button", { name });

      control.focus();
      await user.keyboard("{Enter}");
      const opened = screen.getByRole("region", { name: title });
      expect(opened.contains(document.activeElement)).toBe(true);

      await user.click(screen.getByRole("button", { name: `Close ${title}` }));
      expect(document.activeElement).toBe(control);
    },
  );

  it("offers only direct links without delivery", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);
    await user.click(
      screen.getByRole("button", { name: /Start conversation/ }),
    );
    const card = within(screen.getByRole("region", { name: "Contact" }));
    expect(card.queryByRole("textbox")).toBeNull();
    expect(card.getByRole("link", { name: "LinkedIn" })).toBeTruthy();
    expect(card.getByRole("link", { name: "GitHub" })).toBeTruthy();
  });
  it("opens the contact form ready to type in", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell delivery="inbox" />);

    await user.click(
      screen.getByRole("button", { name: /Start conversation/ }),
    );

    expect(screen.getByRole("textbox", { name: "Message" })).toBeTruthy();
  });
});

it("offers three named social shortcuts in the portfolio navigation", () => {
  render(<ObservatoryShell />);
  const group = within(screen.getByRole("group", { name: "Social profiles" }));
  for (const [name, url] of [
    ["GitHub", "https://github.com/Mystify7777"],
    ["LinkedIn", "https://www.linkedin.com/in/aryan-kumar-mystify7777"],
    ["Instagram", "https://www.instagram.com/primal._.chaos._.x/"],
  ] as const) {
    const link = group.getByRole("link", { name });
    expect(link.getAttribute("href")).toBe(url);
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link.querySelector("svg")).toBeTruthy();
  }
});
