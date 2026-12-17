// @vitest-environment jsdom
import React, { useState } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectsApp } from "@/features/projects/projects-app";
import { useObservatoryStore } from "@/state/use-observatory-store";

beforeEach(() => act(() => useObservatoryStore.setState({ mode: "explorer" })));
afterEach(() => {
  cleanup();
  act(() => useObservatoryStore.setState({ mode: null }));
});

function Navigable({ start }: { start: string }) {
  const [id, setId] = useState(start);
  return <ProjectsApp projectId={id} onSelectProject={setId} />;
}

const article = () => document.querySelector("article")!;
const shown = () => article().getAttribute("data-project");
const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

describe("Explorer project detail", () => {
  it("is its own composition, used only in Explorer mode", () => {
    render(<ProjectsApp projectId="cybershield" />);
    expect(article().getAttribute("data-composition")).toBe("explorer");
    expect(
      screen.getByRole("heading", { level: 2, name: "CyberShield" }),
    ).toBeTruthy();

    // Recruiter has its own composition, never Explorer's.
    act(() => useObservatoryStore.setState({ mode: "recruiter" }));
    expect(article().getAttribute("data-composition")).toBe("recruiter");
    expect(document.querySelector('[data-composition="explorer"]')).toBeNull();
    expect(shown()).toBe("cybershield");

    // Engineer keeps the shared layered renderer, which has no composition.
    act(() => useObservatoryStore.setState({ mode: "engineer" }));
    expect(article().getAttribute("data-composition")).toBeNull();
    expect(document.querySelector('[data-composition="explorer"]')).toBeNull();
    expect(shown()).toBe("cybershield");
  });

  it("walks AquaVeda v0 → v1 → v2 and back to the latest", async () => {
    render(<Navigable start="aquaveda-v2" />);
    expect(screen.getByText("Latest of 3 recorded versions.")).toBeTruthy();

    await click("View AquaVeda v0");
    expect(shown()).toBe("aquaveda-v0");
    await click("View AquaVeda v1");
    expect(shown()).toBe("aquaveda-v1");
    await click("Go to the latest: AquaVeda v2");
    expect(shown()).toBe("aquaveda-v2");
  });

  it("compares the technologies listed for each version", () => {
    render(<ProjectsApp projectId="aquaveda-v2" />);
    const table = screen.getByRole("table");

    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Technology", "v0", "v1", "v2"]);
    const row = within(table).getByRole("rowheader", { name: "Next.js" });
    expect(
      within(row.closest("tr")!)
        .getAllByRole("cell")
        .map((cell) => cell.querySelector(".sr-only")!.textContent),
    ).toEqual(["Not listed", "Not listed", "Listed"]);
  });

  it("offers related projects from listed overlap, not version links", async () => {
    render(<Navigable start="aquaveda-v2" />);
    const links = [
      ...document.querySelectorAll<HTMLElement>("[data-related-project]"),
    ];
    const ids = links.map((link) => link.dataset.relatedProject!);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.some((id) => id.startsWith("aquaveda"))).toBe(false);

    await userEvent.click(links[0]);
    expect(shown()).toBe(ids[0]);
  });

  it("stays useful with no technologies, versions or investigations", () => {
    render(<ProjectsApp projectId="good-finds" onInspect={vi.fn()} />);

    expect(
      screen.getByText("No technologies are recorded for this project yet."),
    ).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.querySelector("[data-related-project]")).toBeNull();
    expect(
      screen.queryByRole("region", { name: "Deeper inspection" }),
    ).toBeNull();
    expect(article().querySelector("img, iframe")).toBeNull();
  });

  it("carries the selected project into the Engine Room", async () => {
    const onInspect = vi.fn();
    render(<ProjectsApp projectId="halotask" onInspect={onInspect} />);

    expect(screen.getByText("The queue is a promise")).toBeTruthy();
    await click("Go to the Engine Room for HaloTask Pro");
    expect(onInspect).toHaveBeenCalledWith("halotask");
  });
});
