// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { ProjectActionBar } from "@/features/projects/project-action-bar";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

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

const start = (mode: ObservatoryMode) => {
  window.localStorage.setItem("observatory.mode", mode);
  act(() =>
    useObservatoryStore.setState({
      mode,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
    }),
  );
  render(<ObservatoryShell />);
  return userEvent.setup();
};
const dock = (name: string) =>
  within(screen.getByRole("navigation", { name: "Applications" })).getByRole(
    "button",
    { name },
  );
const windowOf = (id: string) =>
  document.querySelector<HTMLElement>(`[data-window="${id}"]`);

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("opening a window moves focus into it", () => {
  it("from the dock, so a screen reader lands on what just opened", async () => {
    const user = start("explorer");
    await user.click(dock("Projects"));

    await waitFor(() =>
      expect(document.activeElement).toBe(windowOf("projects")),
    );
  });

  it("and the window's name is what is announced", async () => {
    const user = start("explorer");
    await user.click(dock("Projects"));

    await waitFor(() =>
      expect(document.activeElement?.getAttribute("aria-label")).toBe(
        "Projects",
      ),
    );
  });

  it("but not away from a field the visitor is typing in", async () => {
    const user = start("explorer");
    await user.click(dock("Terminal"));
    const field = await screen.findByRole("textbox", {
      name: "Terminal input",
    });
    await waitFor(() => expect(document.activeElement).toBe(field));

    await user.type(field, "open projects{Enter}");

    await waitFor(() => expect(windowOf("projects")).not.toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(field);
  });
});

describe("page structure for a screen reader", () => {
  it.each([
    ["explorer", "Explorer desktop"],
    ["engineer", "Engineer desktop"],
  ] as const)("%s has a page heading", (mode, heading) => {
    start(mode);
    expect(
      screen.getByRole("heading", { level: 1, name: heading }),
    ).toBeTruthy();
  });

  it("recruiter keeps its own page heading", () => {
    start("recruiter");
    expect(screen.getAllByRole("heading", { level: 1 }).length).toBeGreaterThan(
      0,
    );
  });

  it("has a logo button whose name contains the words on it", () => {
    start("explorer");
    const logo = screen.getByRole("button", { name: /Mystify Observatory/ });

    // Voice control says what it sees. Neither word may be hidden from the name.
    expect(logo.querySelector("[aria-hidden]")).toBeNull();
    for (const span of logo.querySelectorAll("span")) {
      expect(logo.getAttribute("aria-label")).toContain(span.textContent);
    }
  });

  it("has a perspective button whose name contains what it shows", () => {
    start("explorer");
    const button = screen.getByRole("button", { name: /Switch perspective/ });

    // The button reads "Explorer mode" on a wide screen and "Explorer" on a phone.
    expect(button.textContent?.toLowerCase()).toContain("explorer");
    expect(button.getAttribute("aria-label")?.toLowerCase()).toContain(
      "explorer mode",
    );
  });

  it("has a log button whose name includes the words it shows", () => {
    start("engineer");
    const log = screen.getByRole("button", { name: /^System log/ });

    // Its name comes from its content, so what is on screen is in it. On a
    // phone only the entry shows, and "System log" is there for the name alone.
    expect(log.getAttribute("aria-label")).toBeNull();
    expect(log.querySelector(".sr-only")?.textContent).toBe("System log");
  });

  it("names each project's actions, so two on one page are told apart", () => {
    const actions = {
      live: null,
      recordedUrl: null,
      repository: null,
      links: [],
      investigations: 1,
    };
    render(
      <>
        <ProjectActionBar
          actions={actions}
          mode="explorer"
          onInspect={() => {}}
          name="AquaVeda v1"
        />
        <ProjectActionBar
          actions={actions}
          mode="explorer"
          onInspect={() => {}}
          name="AquaVeda v2"
        />
        <ProjectActionBar
          actions={actions}
          mode="explorer"
          onInspect={() => {}}
        />
      </>,
    );

    expect(
      screen
        .getAllByRole("region")
        .map((region) => region.getAttribute("aria-label")),
    ).toEqual([
      "AquaVeda v1 actions",
      "AquaVeda v2 actions",
      "Project actions",
    ]);
  });
});
