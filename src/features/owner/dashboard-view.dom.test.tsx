// @vitest-environment jsdom
import { afterEach, it, expect, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Dashboard } from "@mystify/insights/dashboard";
import { DashboardView } from "./dashboard-view";
import { filters } from "./model";

vi.mock("@mystify/insights/dashboard", () => ({ PAGE_SIZE: 6 }));
vi.mock("next-auth/react", () => ({ signOut: vi.fn(), signIn: vi.fn() }));

afterEach(cleanup);
const empty: Dashboard = {
  metrics: [],
  notes: [],
  totalNotes: 0,
  periodNotes: 0,
  start: "2026-01-01T00:00:00Z",
  end: "2026-01-07T12:00:00Z",
};

it("distinguishes no activity and no feedback", () => {
  render(<DashboardView report={empty} selection={filters({})} />);
  expect(screen.getByText("No opted-in visits in this period.")).toBeTruthy();
  expect(screen.getByText("No feedback in this category yet.")).toBeTruthy();
});

it("keeps feedback plain text and resets pagination when switching category", () => {
  const message = "<img src=x>test note";
  const report = {
    ...empty,
    totalNotes: 13,
    notes: [{ at: empty.end, mode: "engineer", category: "problem", message }],
  };
  const selection = filters({ category: "problem", page: "2" });
  render(<DashboardView report={report} selection={selection} />);
  expect(screen.getByText(message).childElementCount).toBe(0);
  const href = (name: string) =>
    screen.getByRole("link", { name }).getAttribute("href");
  expect(href("Older")).toBe("/owner?days=7&category=problem&page=3#inbox");
  expect(href("suggestion")).toBe(
    "/owner?days=7&category=suggestion&page=1#inbox",
  );
  expect(href("14D")).toBe("/owner?days=14&category=problem&page=2");
});

it("shows daily counts and separates app, per-mode and project time", async () => {
  const user = userEvent.setup();
  const sample = { visits: 2, browsers: 1, ms: 90000 };
  const report: Dashboard = {
    ...empty,
    metrics: [
      { ...sample, dimension: "overview", label: "all" },
      { ...sample, dimension: "mode", label: "engineer" },
      { ...sample, dimension: "daily", label: "2026-01-02" },
      { ...sample, dimension: "surface", label: "desktop" },
      { ...sample, dimension: "mode_surface", label: "engineer/desktop" },
      { ...sample, dimension: "project", label: "test-project" },
    ],
  };
  render(<DashboardView report={report} selection={filters({})} />);
  expect(screen.getByText("100.0%")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: /Jan 2, 2 visits/ }));
  expect(screen.getByText("2 visits · 1 unique")).toBeTruthy();
  await user.selectOptions(screen.getByRole("combobox"), "explorer");
  expect(screen.getByText("No activity for this selection.")).toBeTruthy();
  await user.selectOptions(screen.getByRole("combobox"), "engineer");
  expect(screen.getByRole("rowheader", { name: "desktop" })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Projects" }));
  expect(screen.getByRole("rowheader", { name: "test-project" })).toBeTruthy();
  expect(screen.queryByRole("combobox")).toBeNull();
});
