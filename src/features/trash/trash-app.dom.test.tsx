// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProjectRecord } from "@/data/registry/types";
import type { VaultSources } from "@/features/trash/model";
import { TrashApp } from "@/features/trash";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";

const store = () => useObservatoryStore.getState();

beforeEach(() =>
  act(() => useObservatoryStore.setState({ commands: [], notifications: [] })),
);
afterEach(cleanup);

const make = (
  id: string,
  extra: Partial<ProjectRecord> = {},
): ProjectRecord => ({
  id,
  name: id.toUpperCase(),
  summary: `${id} summary`,
  type: "APPLICATION",
  status: "ARCHIVED",
  ...extra,
});
const sourcesOf = (records: ProjectRecord[]): VaultSources => ({
  getProjects: () => records,
});

const renderVault = (mode: ObservatoryMode, sources?: VaultSources) =>
  render(
    <TrashApp
      mode={mode}
      intent={null}
      navigate={() => {}}
      sources={sources}
    />,
  );

describe("the registry's retired work, in each mode's name", () => {
  it.each([
    ["recruiter", "Recycle Bin"],
    ["explorer", "Archive Vault"],
    ["engineer", "Null Container"],
  ] as const)("%s: titled %s, listing AquaVeda v0", (mode, name) => {
    renderVault(mode);
    expect(screen.getByRole("article", { name })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name })).toBeTruthy();
    const entry = document.querySelector('[data-vault-entry="aquaveda-v0"]')!;
    expect(
      within(entry as HTMLElement).getByRole("heading", { level: 3 })
        .textContent,
    ).toBe("AquaVeda v0");
    expect(screen.getByRole("status").textContent).toBe("1 retired project");
  });

  it("says plainly that nothing is deleted", () => {
    renderVault("recruiter");
    expect(screen.getByText(/Nothing here is deleted/)).toBeTruthy();
  });

  it("says a reason is missing instead of making one up", () => {
    renderVault("recruiter");
    expect(document.querySelector("[data-vault-reason]")!.textContent).toBe(
      "No reason is recorded for this project.",
    );
    expect(document.body.textContent).not.toMatch(/Retired \d{4}/);
  });
});

describe("depth by mode", () => {
  it("Recruiter: no lineage and no identifiers", () => {
    renderVault("recruiter");
    expect(document.querySelector("[data-vault-successor]")).toBeNull();
    expect(document.querySelector("[data-vault-anatomy]")).toBeNull();
  });

  it("Explorer: what followed it, no identifiers", () => {
    renderVault("explorer");
    expect(document.querySelector("[data-vault-successor]")!.textContent).toBe(
      "Succeeded by AquaVeda v1",
    );
    expect(document.querySelector("[data-vault-anatomy]")).toBeNull();
  });

  it("Engineer: the registry's identifiers too", () => {
    renderVault("engineer");
    expect(document.querySelector("[data-vault-anatomy]")!.textContent).toBe(
      "aquaveda-v0 · ARCHIVED · APPLICATION",
    );
  });
});

describe("populated", () => {
  it("shows a recorded reason and date, and counts several projects", () => {
    renderVault(
      "recruiter",
      sourcesOf([
        make("a", {
          archiveReason: "Replaced by a rebuild.",
          archivedAt: "2026-03-04T00:00:00Z",
        }),
        make("b"),
      ]),
    );
    expect(screen.getByRole("status").textContent).toBe("2 retired projects");
    const first = document.querySelector('[data-vault-entry="a"]')!;
    expect(first.textContent).toContain("Why: Replaced by a rebuild.");
    expect(first.textContent).toContain("Retired 2026-03-04");
    const second = document.querySelector('[data-vault-entry="b"]')!;
    expect(second.textContent).toContain("No reason is recorded");
    expect(second.textContent).not.toContain("Retired 2");
  });
});

describe("empty", () => {
  const renderEmpty = () =>
    renderVault("explorer", sourcesOf([make("a", { status: "ACTIVE" })]));

  it("explains that nothing has been retired, and what would appear", () => {
    renderEmpty();
    const empty = document.querySelector("[data-vault-empty]")!;
    expect(empty.textContent).toContain("Nothing has been retired.");
    expect(empty.textContent).toContain("Archived");
    expect(document.querySelector("[data-vault-entry]")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("offers a real next step: browse all projects", async () => {
    const execute = vi.fn();
    act(() =>
      useObservatoryStore.setState({
        commands: [{ id: "projects.open", label: "Open Projects", execute }],
      }),
    );
    renderEmpty();
    await userEvent.click(
      screen.getByRole("button", { name: "Browse all projects" }),
    );
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("says so, rather than doing nothing, if the shell cannot open Projects", async () => {
    renderEmpty();
    await userEvent.click(
      screen.getByRole("button", { name: "Browse all projects" }),
    );
    expect(store().notifications).toHaveLength(1);
    expect(store().notifications[0].message).toContain("could not be opened");
    expect(store().notifications[0].severity).toBe("warning");
    // About this app, so the dock can mark its icon until it is read.
    expect(store().notifications[0].appIds).toEqual(["trash"]);
  });
});

describe("opening a retired project", () => {
  it("runs the shell's command for exactly that project", async () => {
    const mine = vi.fn();
    const other = vi.fn();
    act(() =>
      useObservatoryStore.setState({
        commands: [
          { id: "projects.open.aquaveda-v0", label: "x", execute: mine },
          { id: "projects.open.aquaveda-v1", label: "y", execute: other },
        ],
      }),
    );
    renderVault("recruiter");
    await userEvent.click(
      screen.getByRole("button", { name: "Open AquaVeda v0" }),
    );
    expect(mine).toHaveBeenCalledTimes(1);
    expect(other).not.toHaveBeenCalled();
  });

  it("is reported, not silent, when the shell has no command for it", async () => {
    renderVault("recruiter");
    await userEvent.click(
      screen.getByRole("button", { name: "Open AquaVeda v0" }),
    );
    expect(store().notifications[0].message).toBe(
      "AquaVeda v0 could not be opened from here. Try the Projects window.",
    );
    expect(store().notifications[0].appIds).toEqual(["trash"]);
  });

  it("works from the keyboard", async () => {
    const execute = vi.fn();
    act(() =>
      useObservatoryStore.setState({
        commands: [{ id: "projects.open.aquaveda-v0", label: "x", execute }],
      }),
    );
    renderVault("recruiter");
    screen.getByRole("button", { name: "Open AquaVeda v0" }).focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(execute).toHaveBeenCalledTimes(2);
  });
});

describe("it collects nothing", () => {
  it.each(["recruiter", "explorer", "engineer"] as const)(
    "%s: no form, no input and no promise that anything is sent or kept",
    (mode) => {
      renderVault(mode);
      expect(
        document.querySelector("form, input, textarea, select"),
      ).toBeNull();
      expect(document.body.textContent).not.toMatch(
        /feedback|submit|observation|sent|delivered|received|saved/i,
      );
    },
  );
});
