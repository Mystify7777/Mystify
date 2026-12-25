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
vi.mock("@/features/mode-boot", () => ({
  ModeBootSequence: ({ onComplete }: { onComplete: () => void }) => {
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
  window.localStorage.setItem("observatory.mode", "recruiter");
  resetStore();
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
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
    // Recruiter opens on the project's own title, not the entry question.
    expect(
      within(win).getByRole("heading", { level: 2, name: "CyberShield" }),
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

  it("shows the third flagship in Recruiter's case-study composition", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);

    await user.click(
      await screen.findByRole("button", { name: "View Project: StockSphere" }),
    );

    const article = projectsWindow()!.querySelector("article")!;
    expect(article.getAttribute("data-project")).toBe("stocksphere");
    expect(article.getAttribute("data-composition")).toBe("recruiter");
    expect(
      within(article).getByRole("button", {
        name: /More evidence and decisions/,
      }),
    ).toBeTruthy();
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

const command = (id: string) =>
  useObservatoryStore.getState().commands.find((item) => item.id === id);
const run = (id: string) => act(() => command(id)!.execute());

it("opens the same protected owner route from the palette and terminal", async () => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  try {
    const user = userEvent.setup();
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });
    await user.keyboard("{Control>}k{/Control}");
    await user.type(
      await screen.findByRole("combobox"),
      "Owner Dashboard{Enter}",
    );
    expect(open).toHaveBeenCalledWith(
      "/owner",
      "_blank",
      "noopener,noreferrer",
    );
    await user.click(screen.getByRole("button", { name: "Terminal" }));
    await user.type(await screen.findByRole("textbox"), "owner{Enter}");
    expect(open).toHaveBeenCalledTimes(2);
  } finally {
    open.mockRestore();
  }
});

describe("direct project navigation", () => {
  it("registers Open Projects plus one command per registry project", async () => {
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });

    const ids = useObservatoryStore
      .getState()
      .commands.map((item) => item.id)
      .filter((id) => id.startsWith("projects.open"));

    expect(ids.sort()).toEqual(
      [
        "projects.open",
        "projects.open.aquaveda-v0",
        "projects.open.aquaveda-v1",
        "projects.open.aquaveda-v2",
        "projects.open.cybershield",
        "projects.open.devlens",
        "projects.open.halotask",
        "projects.open.mystify",
        "projects.open.shopstock",
        "projects.open.stocksphere",
        "projects.open.sweety",
        "projects.open.good-finds",
        "projects.open.word-wizards",
      ].sort(),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("labels each command with the project and its version", async () => {
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });

    expect(command("projects.open.aquaveda-v1")!.label).toBe(
      "Open project: AquaVeda v1",
    );
    expect(command("projects.open.devlens")!.label).toBe(
      "Open project: DevLens",
    );
  });

  it("opens the project index in the shared window", async () => {
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });

    run("projects.open");

    const win = projectsWindow()!;
    expect(win.querySelector('[data-view="index"]')).not.toBeNull();
    expect(win.querySelectorAll("[data-project-entry]")).toHaveLength(12);
  });

  it("opens any project directly by id, including every AquaVeda version", async () => {
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });

    for (const id of [
      "aquaveda-v0",
      "aquaveda-v1",
      "aquaveda-v2",
      "devlens",
      "stocksphere",
    ]) {
      run(`projects.open.${id}`);
      expect(
        projectsWindow()!
          .querySelector("article")!
          .getAttribute("data-project"),
        id,
      ).toBe(id);
    }
    expect(screen.getAllByRole("region", { name: "StockSphere" })).toHaveLength(
      1,
    );
    expect(
      useObservatoryStore.getState().windows.filter((w) => w.id === "projects"),
    ).toHaveLength(1);
  });

  it("navigates index → project → index → project through one window", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });

    run("projects.open");
    await user.click(
      projectsWindow()!.querySelector('[data-project-entry="stocksphere"]')!,
    );
    expect(
      projectsWindow()!.querySelector("article")!.getAttribute("data-project"),
    ).toBe("stocksphere");

    await user.click(
      within(projectsWindow()!).getByRole("button", { name: "← All projects" }),
    );
    expect(
      projectsWindow()!.querySelector('[data-view="index"]'),
    ).not.toBeNull();

    await user.click(
      projectsWindow()!.querySelector('[data-project-entry="devlens"]')!,
    );
    expect(
      projectsWindow()!.querySelector("article")!.getAttribute("data-project"),
    ).toBe("devlens");
    expect(screen.getAllByRole("region", { name: "DevLens" })).toHaveLength(1);
  });

  it("is deterministic: Open Projects always lands on the index, even after a project", async () => {
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });

    run("projects.open.halotask");
    run("projects.open");
    expect(
      projectsWindow()!.querySelector('[data-view="index"]'),
    ).not.toBeNull();

    run("projects.open");
    expect(
      projectsWindow()!.querySelector('[data-view="index"]'),
    ).not.toBeNull();
  });

  it("recovers after the window is closed", async () => {
    const user = userEvent.setup();
    render(<ObservatoryShell />);
    await user.click(
      await screen.findByRole("button", { name: "View Project: CyberShield" }),
    );
    await user.click(screen.getByRole("button", { name: "Close Projects" }));
    expect(projectsWindow()).toBeNull();

    run("projects.open");

    expect(
      projectsWindow()!.querySelector('[data-view="index"]'),
    ).not.toBeNull();
  });

  it("shows the four featured Recruiter cards in order", async () => {
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });

    const cards = [...document.querySelectorAll("[data-flagship]")].map(
      (node) => node.getAttribute("data-flagship"),
    );

    expect(cards).toEqual([
      "aquaveda-v2",
      "halotask",
      "cybershield",
      "stocksphere",
    ]);
  });

  it("removes its commands when the shell unmounts", async () => {
    const view = render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });
    expect(command("projects.open")).toBeDefined();

    view.unmount();

    expect(command("projects.open")).toBeUndefined();
    expect(command("projects.open.cybershield")).toBeUndefined();
  });
});

describe("the dock at the gateway", () => {
  const atGateway = () => {
    window.localStorage.removeItem("observatory.mode");
    act(() => useObservatoryStore.setState({ mode: null, windows: [] }));
  };
  const dock = () => screen.queryByRole("navigation", { name: "Applications" });

  it("is left out when there is no mode and no window", async () => {
    atGateway();
    render(<ObservatoryShell />);
    await screen.findByRole("radiogroup", { name: "Observatory perspectives" });
    expect(dock()).toBeNull();
    expect(screen.queryByText("no open windows")).toBeNull();
  });

  it("is kept at the gateway while a window is open", async () => {
    atGateway();
    act(() =>
      useObservatoryStore
        .getState()
        .openWindow({ id: "demo", title: "Demo", appId: "demo" }),
    );
    render(<ObservatoryShell />);
    await screen.findByRole("radiogroup", { name: "Observatory perspectives" });
    expect(dock()).not.toBeNull();
  });

  it("is present in every mode, with or without windows", async () => {
    render(<ObservatoryShell />);
    await screen.findByRole("button", { name: "View Project: CyberShield" });
    expect(dock()).not.toBeNull();
  });
});

describe("desktop icons below the Portfolio navigation", () => {
  const navEnd = () =>
    document.documentElement.style.getPropertyValue("--desktop-icons-top");

  afterEach(() => vi.restoreAllMocks());

  it("starts the left-edge icons below the navigation's full height", async () => {
    // jsdom has no layout: give the wrapped navigation a height of 150px.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.getAttribute("aria-label") === "Portfolio" ? 150 : 0;
      },
    );
    window.localStorage.setItem("observatory.mode", "explorer");
    act(() => useObservatoryStore.setState({ mode: "explorer" }));
    render(<ObservatoryShell />);
    const icons = await screen.findByRole("region", {
      name: "Explorer desktop",
    });

    expect(navEnd()).toBe("158px");
    expect(icons.className).toContain(
      "top-[max(3rem,var(--desktop-icons-top,0px))]",
    );
  });

  it("does not reserve a left margin beside the icons any more", async () => {
    window.localStorage.setItem("observatory.mode", "engineer");
    act(() => useObservatoryStore.setState({ mode: "engineer" }));
    render(<ObservatoryShell />);
    const nav = await screen.findByRole("navigation", { name: "Portfolio" });

    expect(nav.className).toContain("flex-wrap");
    expect(nav.className).not.toContain("pl-32");
  });

  it("clears the published offset when the shell unmounts", async () => {
    render(<ObservatoryShell />);
    await screen.findByRole("navigation", { name: "Portfolio" });
    expect(navEnd()).not.toBe("");

    cleanup();
    expect(navEnd()).toBe("");
  });
});
