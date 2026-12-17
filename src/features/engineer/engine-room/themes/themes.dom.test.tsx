// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EngineRoom } from "..";
import { THEMES } from "./content";

afterEach(cleanup);
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const entry = (id: string) =>
  fireEvent.click(document.querySelector(`[data-theme-entry="${id}"]`)!);
const intent = { target: { kind: "project" as const, id: "devlens" } };

describe("Engine Room questions", () => {
  it("lands on the questions, and on the project when one is asked for", () => {
    render(<EngineRoom />);
    expect(document.querySelectorAll("[data-theme-entry]")).toHaveLength(
      THEMES.length,
    );
    cleanup();
    render(<EngineRoom intent={intent} />);
    expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe(
      "devlens",
    );
  });

  it("moves focus to the question and offers no empty links", () => {
    render(<EngineRoom />);
    entry("untrusted-input");
    expect(document.activeElement?.textContent).toBe(THEMES[1].question);
    expect(screen.queryByRole("button", { name: /in Projects/ })).toBeNull();
  });

  it("follows a repeat request for a project after browsing questions", () => {
    const onNavigate = vi.fn();
    const { rerender } = render(
      <EngineRoom intent={intent} onNavigate={onNavigate} />,
    );
    press("By question");
    expect(onNavigate).toHaveBeenLastCalledWith({});
    rerender(<EngineRoom intent={{}} onNavigate={onNavigate} />);
    rerender(<EngineRoom intent={intent} onNavigate={onNavigate} />);
    expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe(
      "devlens",
    );
  });

  it("restores a remembered question, and reports each change", () => {
    const onNavigate = vi.fn();
    render(
      <EngineRoom
        intent={{ view: "untrusted-input" }}
        onNavigate={onNavigate}
      />,
    );
    expect(
      document.querySelector('[data-theme-id="untrusted-input"]'),
    ).toBeTruthy();
    press("All questions");
    expect(onNavigate).toHaveBeenLastCalledWith({});
    entry("honest-waiting");
    expect(onNavigate).toHaveBeenLastCalledWith({ view: "honest-waiting" });
  });

  it("falls back to the list for a question that no longer exists", () => {
    render(<EngineRoom intent={{ view: "removed-question" }} />);
    expect(document.querySelectorAll("[data-theme-entry]")).toHaveLength(
      THEMES.length,
    );
  });
});
