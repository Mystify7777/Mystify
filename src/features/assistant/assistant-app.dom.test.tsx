// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AssistantApp } from "@/features/assistant/assistant-app";
import type { AppIntent } from "@/components/shell/apps/contract";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";

beforeEach(() =>
  act(() => useObservatoryStore.setState({ commands: [], notifications: [] })),
);
afterEach(cleanup);

const renderApp = (
  mode: ObservatoryMode,
  intent: AppIntent | null = null,
  navigate: (intent: AppIntent) => void = () => {},
) => render(<AssistantApp mode={mode} intent={intent} navigate={navigate} />);

describe("the Assistant", () => {
  it.each([
    ["recruiter", "Get help"],
    ["explorer", "Observatory guide"],
    ["engineer", "System assistant"],
  ] as const)("%s: is labelled %s", (mode, label) => {
    renderApp(mode);
    expect(screen.getByRole("article", { name: label })).toBeTruthy();
  });

  it("runs the shell command for a destination", async () => {
    const execute = vi.fn();
    act(() =>
      useObservatoryStore.getState().registerCommand({
        id: "projects.open",
        label: "Open Projects",
        execute,
      }),
    );
    renderApp("recruiter");

    await userEvent.click(
      screen.getByRole("button", { name: /Open Projects/ }),
    );

    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("offers no destination the shell cannot open", () => {
    renderApp("explorer");
    expect(document.querySelector("[data-guide-stop]")).toBeNull();
  });

  it("asks the shell to select, then clear, a question", async () => {
    const navigate = vi.fn();
    const user = userEvent.setup();
    const { rerender } = renderApp("explorer", null, navigate);

    await user.click(screen.getByRole("button", { name: /Journey/ }));
    expect(navigate).toHaveBeenLastCalledWith({ view: "journey" });

    rerender(
      <AssistantApp
        mode="explorer"
        intent={{ view: "journey" }}
        navigate={navigate}
      />,
    );
    const open = screen.getByRole("button", { name: /Journey/ });
    expect(open.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById("assistant-answer-journey")).not.toBeNull();

    await user.click(open);
    expect(navigate).toHaveBeenLastCalledWith({ view: "" });
  });

  it("tolerates a remembered question that no longer exists", () => {
    renderApp("engineer", { view: "removed-question" });
    expect(document.querySelector('[id^="assistant-answer-"]')).toBeNull();
  });

  it("reserves a chat that is visibly disabled and sends nothing", () => {
    renderApp("recruiter");
    const slot = document.querySelector(
      '[data-assistant-chat="not-connected"]',
    );
    expect(slot).not.toBeNull();
    expect(
      (
        screen.getByLabelText(
          /Message \(chat not connected\)/,
        ) as HTMLTextAreaElement
      ).disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Send" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(screen.getByText(/Not connected yet/)).toBeTruthy();
  });
});
