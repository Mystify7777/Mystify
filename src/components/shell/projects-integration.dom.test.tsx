// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

// Boot animations are timing, not behavior under test here: complete instantly.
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

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];

const reset = () => {
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
  useObservatoryStore.setState({
    mode: null,
    windows: [],
    activeWindowId: null,
    nextZIndex: 1,
  });
};

beforeEach(reset);
afterEach(() => {
  cleanup();
  reset();
});

function renderShell(mode: ObservatoryMode | null, url = "/") {
  window.history.replaceState(null, "", url);
  if (mode) window.localStorage.setItem("observatory.mode", mode);
  render(<ObservatoryShell />);
}

const projectsWindow = () => screen.queryByRole("region", { name: "Projects" });
const shownProject = () =>
  projectsWindow()?.querySelector("article")?.getAttribute("data-project");
const shownMode = () =>
  projectsWindow()?.querySelector("article")?.getAttribute("data-mode");
const click = (name: string | RegExp) =>
  userEvent.click(screen.getByRole("button", { name }));
const openEntry = (id: string) =>
  userEvent.click(
    projectsWindow()!.querySelector(`[data-project-entry="${id}"]`)!,
  );

async function switchMode(mode: string) {
  await userEvent.click(
    screen.getByRole("button", { name: /Switch perspective$/ }),
  );
  await userEvent.click(
    within(
      screen.getByRole("dialog", { name: "Switch perspective" }),
    ).getByRole("button", { name: new RegExp(`^${mode}`, "i") }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Switch mode" }));
}

describe("Projects in every mode", () => {
  it.each(MODES)(
    "%s: index → project at that depth → index, over the same records",
    async (mode) => {
      renderShell(mode);
      await click("Browse all projects");
      if (mode === "explorer") {
        // Explorer's window opens on the Showcase; the index is one click on.
        await userEvent.click(
          within(projectsWindow()!).getAllByRole("button", {
            name: "Browse all projects",
          })[0],
        );
      }

      expect(
        projectsWindow()!.querySelectorAll("[data-project-entry]"),
      ).toHaveLength(12);

      await openEntry("cybershield");
      expect(shownProject()).toBe("cybershield");
      expect(shownMode()).toBe(mode);
      // Registry anatomy belongs to Engineer only.
      expect(
        within(projectsWindow()!).queryByText("Registry id") !== null,
      ).toBe(mode === "engineer");

      await click("← All projects");
      expect(
        projectsWindow()!.querySelector('[data-view="index"]'),
      ).not.toBeNull();
    },
  );

  it("re-applies depth to an open project when the mode is switched", async () => {
    renderShell("engineer");
    await click("Browse all projects");
    await openEntry("cybershield");
    expect(within(projectsWindow()!).getByText("Registry id")).toBeTruthy();

    await switchMode("recruiter");

    expect(shownProject()).toBe("cybershield");
    expect(shownMode()).toBe("recruiter");
    expect(within(projectsWindow()!).queryByText("Registry id")).toBeNull();
  });

  it("keeps the selection through every mode, minimized or not", async () => {
    renderShell("explorer", "/?project=aquaveda-v1");
    const facts = () =>
      within(projectsWindow()!).getByRole("heading", { level: 2 }).textContent;
    const original = facts();
    await click("Minimize Projects");

    for (const mode of ["engineer", "recruiter", "explorer"]) {
      await switchMode(mode);
      // Switching alone never reopens the window the visitor put away.
      expect(projectsWindow()).toBeNull();
    }
    await userEvent.click(
      within(
        screen.getByRole("navigation", { name: "Applications" }),
      ).getByRole("button", { name: "Projects" }),
    );

    expect(shownProject()).toBe("aquaveda-v1");
    expect(shownMode()).toBe("explorer");
    expect(facts()).toBe(original);
  });

  it("opens the shared renderer from an Explorer card", async () => {
    renderShell("explorer");
    expect(document.querySelector("[data-explorer-card]")).toBeNull();
    await userEvent.click(
      within(
        screen.getByRole("navigation", { name: "Applications" }),
      ).getByRole("button", { name: "Discover" }),
    );
    await userEvent.click(
      document.querySelector('[data-explorer-card="aquaveda-v1"]')!,
    );
    await click("Open full project");

    expect(shownProject()).toBe("aquaveda-v1");
    expect(shownMode()).toBe("explorer");
  });

  it("opens HaloTask Pro from the Engineer investigation", async () => {
    renderShell("engineer");
    expect(
      screen.queryByRole("heading", { name: "The queue is a promise" }),
    ).toBeNull();
    await userEvent.click(
      within(
        screen.getByRole("navigation", { name: "Applications" }),
      ).getByRole("button", { name: "Engine Room" }),
    );
    await click("By project");
    expect(
      screen.getByRole("heading", { name: "The queue is a promise" }),
    ).toBeTruthy();

    await click("Open HaloTask Pro in Projects");

    expect(shownProject()).toBe("halotask");
    expect(shownMode()).toBe("engineer");
  });

  it.each(MODES)("%s: walks the AquaVeda evolution chain", async (mode) => {
    renderShell(mode, "/?project=aquaveda-v0");
    const chain = () =>
      [...projectsWindow()!.querySelectorAll("[data-evolution-node]")].map(
        (node) => node.getAttribute("data-evolution-node"),
      );
    const versions = ["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"];

    if (mode === "recruiter") {
      // Recruiter lists the versions under the title instead of a layer.
      const history = within(
        projectsWindow()!.querySelector<HTMLElement>(
          '[aria-label="Version history"]',
        )!,
      );
      expect(history.getAllByRole("listitem")).toHaveLength(versions.length);
      await click(/^v2 · /);
      expect(shownProject()).toBe("aquaveda-v2");
      expect(
        projectsWindow()!.querySelector(
          '[aria-label="Version history"] [aria-current]',
        )!.textContent,
      ).toMatch(/^v2/);
      return;
    }

    expect(chain()).toEqual(versions);

    // Explorer shows the chain open; the other modes keep it collapsed.
    if (mode !== "explorer") await click(/Evolution/);
    await click("View AquaVeda v2");

    expect(shownProject()).toBe("aquaveda-v2");
    expect(chain()).toEqual(versions);
  });
});

describe("project links", () => {
  it("waits for a first-time visitor to choose a mode", async () => {
    renderShell(null, "/?project=devlens");
    expect(projectsWindow()).toBeNull();

    act(() => useObservatoryStore.getState().setMode("explorer"));

    expect(shownProject()).toBe("devlens");
    expect(shownMode()).toBe("explorer");
  });

  it("handles an unknown id and recovers to the index", async () => {
    renderShell("recruiter", "/?project=nope");
    expect(
      within(projectsWindow()!).getByText(
        "This project is not in the registry.",
      ),
    ).toBeTruthy();

    await click("← All projects");

    expect(
      projectsWindow()!.querySelector('[data-view="index"]'),
    ).not.toBeNull();
  });

  it("does not reopen a closed link when the mode changes", async () => {
    renderShell("recruiter", "/?project=devlens");
    await click("Close Projects");

    await switchMode("engineer");

    expect(projectsWindow()).toBeNull();
  });

  it.each(["/", "/?project="])("opens nothing for %s", (url) => {
    renderShell("recruiter", url);
    expect(projectsWindow()).toBeNull();
  });
});
