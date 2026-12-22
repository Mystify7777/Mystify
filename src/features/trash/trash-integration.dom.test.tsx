// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ObservatoryShell } from "@/components/shell/observatory-shell";
import { TRASH_NAMES } from "@/features/trash/model";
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

const MODES: ObservatoryMode[] = ["recruiter", "explorer", "engineer"];
const store = () => useObservatoryStore.getState();

const reset = () => {
  window.localStorage.clear();
  act(() =>
    useObservatoryStore.setState({
      mode: null,
      windows: [],
      activeWindowId: null,
      nextZIndex: 1,
      notifications: [],
      commands: [],
    }),
  );
};
beforeEach(reset);
afterEach(() => {
  cleanup();
  reset();
});

function start(mode: ObservatoryMode) {
  window.localStorage.setItem("observatory.mode", mode);
  window.localStorage.setItem(
    "observatory.quickAccess",
    JSON.stringify({ dismissed: true }),
  );
  render(<ObservatoryShell />);
}

const dock = () =>
  within(
    screen
      .getByRole("navigation", { name: "Applications" })
      .closest("[data-chrome-zone='bottom']") as HTMLElement,
  );
const trashButton = () => dock().getByRole("button", { name: "Trash" });
const vaultWindow = (name: string) => screen.queryByRole("region", { name });

describe("Trash in the dock is a real destination", () => {
  it.each(MODES)(
    "%s: an enabled launcher, not a 'not built yet' placeholder",
    (mode) => {
      start(mode);
      const button = trashButton();
      expect(button.getAttribute("aria-disabled")).toBeNull();
      expect(button.getAttribute("aria-haspopup")).toBeNull();
      expect(button.getAttribute("data-state")).not.toBe("unavailable");
      expect(button.getAttribute("data-tip")).not.toMatch(/not built/i);
    },
  );

  it.each(MODES)(
    "%s: the label stays 'Trash' and the tooltip is the mode's name",
    (mode) => {
      start(mode);
      expect(trashButton().textContent).toContain("Trash");
      expect(trashButton().getAttribute("data-tip")).toBe(TRASH_NAMES[mode]);
    },
  );

  it("stays the last application, apart from Commands", () => {
    start("recruiter");
    const names = within(
      screen
        .getByRole("navigation", { name: "Applications" })
        .closest("[data-chrome-zone='bottom']") as HTMLElement,
    )
      .getAllByRole("button")
      .map((button) => button.textContent?.trim().split(/\s+/)[0]);
    expect(names.slice(-2)).toEqual(["Trash", "Commands"]);
  });
});

describe("opening it", () => {
  it.each(MODES)(
    "%s: opens a window named for the mode, with its content",
    async (mode) => {
      start(mode);
      await userEvent.click(trashButton());

      const name = TRASH_NAMES[mode];
      const win = await screen.findByRole("region", { name });
      expect(within(win).getByRole("heading", { level: 2, name })).toBeTruthy();
      expect(
        win.querySelector('[data-vault-entry="aquaveda-v0"]'),
      ).not.toBeNull();
      expect(trashButton().getAttribute("aria-current")).toBe("true");
      expect(store().windows.find((w) => w.id === "trash")?.title).toBe(name);
    },
  );

  it("opens from the keyboard: Enter and Space", async () => {
    start("explorer");
    for (const key of ["{Enter}", " "]) {
      trashButton().focus();
      await userEvent.keyboard(key);
      expect(
        await screen.findByRole("region", { name: "Archive Vault" }),
      ).toBeTruthy();
      await userEvent.click(
        screen.getByRole("button", { name: "Close Archive Vault" }),
      );
      expect(vaultWindow("Archive Vault")).toBeNull();
    }
  });

  it("reuses its one window when opened again", async () => {
    start("recruiter");
    await userEvent.click(trashButton());
    await userEvent.click(trashButton());
    expect(store().windows.filter((w) => w.id === "trash")).toHaveLength(1);
  });

  it("can be found and opened from the command palette by its mode name", async () => {
    start("recruiter");
    await userEvent.keyboard("{Control>}k{/Control}");
    const palette = screen.getByRole("dialog", { name: /Command Palette/i });
    await userEvent.type(within(palette).getByRole("combobox"), "recycle");
    await userEvent.click(
      within(palette).getByRole("option", { name: /Open Recycle Bin/ }),
    );
    expect(
      await screen.findByRole("region", { name: "Recycle Bin" }),
    ).toBeTruthy();
  });

  it("is still found by the other modes' names for it, through its keywords", async () => {
    start("recruiter");
    await userEvent.keyboard("{Control>}k{/Control}");
    const palette = screen.getByRole("dialog", { name: /Command Palette/i });
    await userEvent.type(within(palette).getByRole("combobox"), "archive");
    expect(
      within(palette).getByRole("option", { name: /Open Recycle Bin/ }),
    ).toBeTruthy();
  });
});

describe("a mode switch with it open", () => {
  it("renames the open window and its heading, without reopening it", async () => {
    start("recruiter");
    await userEvent.click(trashButton());
    const win = await screen.findByRole("region", { name: "Recycle Bin" });

    act(() => store().setMode("explorer"));

    expect(screen.getByRole("region", { name: "Archive Vault" })).toBe(win);
    expect(
      within(win).getByRole("heading", { level: 2, name: "Archive Vault" }),
    ).toBeTruthy();
    expect(store().windows.find((w) => w.id === "trash")?.title).toBe(
      "Archive Vault",
    );

    act(() => store().setMode("engineer"));
    expect(screen.getByRole("region", { name: "Null Container" })).toBe(win);
  });

  it("changes its depth with the mode, in the same window", async () => {
    start("recruiter");
    await userEvent.click(trashButton());
    const win = await screen.findByRole("region", { name: "Recycle Bin" });
    expect(win.querySelector("[data-vault-anatomy]")).toBeNull();

    act(() => store().setMode("engineer"));
    expect(win.querySelector("[data-vault-anatomy]")).not.toBeNull();
  });
});

describe("opening a retired project from it", () => {
  it.each(MODES)(
    "%s: reaches the shared Projects window on that project",
    async (mode) => {
      start(mode);
      await userEvent.click(trashButton());
      await userEvent.click(
        await screen.findByRole("button", { name: "Open AquaVeda v0" }),
      );

      const projects = screen.getByRole("region", { name: "Projects" });
      const article = projects.querySelector("article")!;
      expect(article.getAttribute("data-project")).toBe("aquaveda-v0");
      expect(article.getAttribute("data-mode")).toBe(mode);
    },
  );
});

describe("app-facing names follow the mode, wherever the app is named", () => {
  const backButton = () => screen.getByRole("button", { name: /Back to/ });

  it("the Projects window says 'Back to' the app by the mode's name", async () => {
    start("recruiter");
    await userEvent.click(trashButton());
    await userEvent.click(
      await screen.findByRole("button", { name: "Open AquaVeda v0" }),
    );
    expect(backButton().textContent).toBe("← Back to Recycle Bin");
  });

  it("and keeps following the mode after a switch", async () => {
    start("recruiter");
    await userEvent.click(trashButton());
    await userEvent.click(
      await screen.findByRole("button", { name: "Open AquaVeda v0" }),
    );
    act(() => store().setMode("explorer"));
    expect(backButton().textContent).toBe("← Back to Archive Vault");
    act(() => store().setMode("engineer"));
    expect(backButton().textContent).toBe("← Back to Null Container");
  });

  it("returns to that app's window when pressed", async () => {
    start("explorer");
    await userEvent.click(trashButton());
    await userEvent.click(
      await screen.findByRole("button", { name: "Open AquaVeda v0" }),
    );
    await userEvent.click(backButton());
    expect(
      screen
        .getByRole("region", { name: "Archive Vault" })
        .getAttribute("data-active"),
    ).toBe("true");
  });

  it("leaves the dock's own label fixed as 'Trash' in every mode", () => {
    for (const mode of MODES) {
      cleanup();
      reset();
      start(mode);
      expect(trashButton().textContent).toContain("Trash");
      expect(trashButton().textContent).not.toContain(TRASH_NAMES[mode]);
    }
  });
});

describe("the window limit applies to it like any app", () => {
  it("Recruiter: refused at two windows, naming it by the mode's name", async () => {
    start("recruiter");
    await userEvent.click(dock().getByRole("button", { name: "Projects" }));
    await userEvent.click(dock().getByRole("button", { name: "Profile" }));
    await userEvent.click(trashButton());

    expect(vaultWindow("Recycle Bin")).toBeNull();
    const dialog = screen.getByRole("dialog", { name: "Window limit reached" });
    expect(dialog.textContent).toContain("Recycle Bin");
  });
});
