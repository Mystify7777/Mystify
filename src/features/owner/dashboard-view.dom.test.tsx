// @vitest-environment jsdom
import { afterEach, it, expect, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Dashboard } from "@mystify/insights/dashboard";
import { DashboardView } from "./dashboard-view";
import { filters } from "./model";

import { updateContact, updateFeedback } from "./update";
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("./update", () => ({
  updateContact: vi.fn(),
  updateFeedback: vi.fn(),
}));
vi.mock("@mystify/insights/dashboard", () => ({ PAGE_SIZE: 6 }));
vi.mock("next-auth/react", () => ({ signOut: vi.fn(), signIn: vi.fn() }));

afterEach(cleanup);
const empty: Dashboard = {
  metrics: [],
  weeks: [],
  notes: [],
  unread: 0,
  totalNotes: 0,
  periodNotes: 0,
  start: "2026-01-01T00:00:00Z",
  end: "2026-01-07T12:00:00Z",
};

it("distinguishes no activity and no feedback", () => {
  render(<DashboardView report={empty} selection={filters({})} />);
  expect(screen.getByText("No opted-in visits in this period.")).toBeTruthy();
  expect(screen.getByText(/Return rate appears/)).toBeTruthy();
  expect(screen.getByText("No feedback matches these filters.")).toBeTruthy();
});

it("keeps feedback plain text and resets pagination when switching category", () => {
  const message = "<img src=x>test note";
  const report = {
    ...empty,
    totalNotes: 13,
    notes: [
      {
        id: "test",
        status: "unread" as const,
        at: empty.end,
        mode: "engineer",
        category: "problem",
        message,
      },
    ],
  };
  const selection = filters({ category: "problem", page: "2" });
  render(<DashboardView report={report} selection={selection} />);
  expect(screen.getByText(message).childElementCount).toBe(0);
  const href = (name: string) =>
    screen.getByRole("link", { name }).getAttribute("href");
  expect(href("Download all matching feedback as CSV")).toBe(
    "/owner/export?kind=feedback&category=problem&status=inbox",
  );
  expect(href("Download modes as CSV")).toBe("/owner/export?kind=modes&days=7");
  expect(href("Download analytics as CSV")).toBe(
    "/owner/export?kind=analytics&days=7",
  );
  expect(href("Older")).toBe("/owner?days=7&category=problem&page=3#inbox");
  expect(href("suggestion")).toBe(
    "/owner?days=7&category=suggestion&page=1#inbox",
  );
  expect(href("14D")).toBe("/owner?days=14&category=problem&page=2");
});

it("shows daily counts and separates app, per-mode and project time", async () => {
  const user = userEvent.setup();
  const sample = { visits: 2, browsers: 1, returningBrowsers: 1, ms: 90000 };
  const report: Dashboard = {
    ...empty,
    metrics: [
      { ...sample, dimension: "overview", label: "all" },
      { ...sample, dimension: "mode", label: "engineer" },
      { ...sample, dimension: "daily", label: "2026-01-02" },
      { ...sample, dimension: "surface", label: "desktop" },
      { ...sample, dimension: "mode_surface", label: "engineer/desktop" },
      { ...sample, dimension: "project", label: "test-project" },
      {
        ...sample,
        dimension: "mode_project",
        label: "engineer/test-project",
        visits: 1,
        ms: 15000,
      },
    ],
  };
  render(<DashboardView report={report} selection={filters({})} />);
  expect(screen.getAllByText("100.0%")).toHaveLength(2);
  await user.click(
    screen.getByRole("button", { name: "Jan 2, 0 new, 1 returning" }),
  );
  expect(screen.getByText("Jan 2 · 0 new · 1 returning")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: /Jan 2, 2 visits/ }));
  expect(screen.getByText("2 visits · 1 unique")).toBeTruthy();
  await user.selectOptions(screen.getByRole("combobox"), "explorer");
  expect(screen.getByText("No activity for this selection.")).toBeTruthy();
  await user.selectOptions(screen.getByRole("combobox"), "engineer");
  expect(screen.getByRole("rowheader", { name: "desktop" })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Projects" }));
  const filter = screen.getByRole("combobox", {
    name: "Filter projects by mode",
  });
  expect(screen.getByText("test-project")).toBeTruthy();
  expect(
    screen
      .getByRole("link", { name: "Download projects as CSV" })
      .getAttribute("href"),
  ).toBe("/owner/export?kind=projects&days=7&mode=engineer");
  expect(screen.getByText("15s active")).toBeTruthy();
  const repeats = () =>
    screen.getByText("Repeat visits").nextElementSibling?.textContent;
  expect(repeats()).toBe("0");
  await user.selectOptions(filter, "explorer");
  expect(screen.getByText("No activity for this selection.")).toBeTruthy();
  await user.selectOptions(filter, "all");
  expect(repeats()).toBe("1");
  expect(screen.getByText("Avg / visit").nextElementSibling?.textContent).toBe(
    "45s",
  );
});

it("keeps filters, retries failed changes and restores archived feedback", async () => {
  const user = userEvent.setup();
  const report: Dashboard = {
    ...empty,
    unread: 3,
    totalNotes: 1,
    notes: [
      {
        id: "test",
        status: "archived",
        at: empty.end,
        mode: "engineer",
        category: "problem",
        message: "Test",
      },
    ],
  };
  render(
    <DashboardView
      report={report}
      selection={filters({ status: "archived", category: "problem" })}
    />,
  );
  expect(screen.getByText(/3 unread/)).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "unread" }).getAttribute("href"),
  ).toBe("/owner?days=7&category=problem&page=1&status=unread#inbox");
  vi.mocked(updateFeedback)
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  const restore = screen.getByRole("button", { name: "Restore as unread" });
  await user.click(restore);
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(refresh).not.toHaveBeenCalled();
  await user.click(restore);
  expect(updateFeedback).toHaveBeenCalledWith("test", "unread");
  expect(refresh).toHaveBeenCalledOnce();
});

it("shows relative changes, percentage points and zero baselines", () => {
  const report = {
    ...empty,
    weeks: [
      {
        start: "2026-01-08",
        end: "2026-01-14",
        visits: 6,
        browsers: 4,
        returningBrowsers: 3,
        ms: 30000,
        feedback: 1,
      },
      {
        start: "2026-01-01",
        end: "2026-01-07",
        visits: 4,
        browsers: 4,
        returningBrowsers: 2,
        ms: 40000,
        feedback: 0,
      },
    ],
  };
  render(<DashboardView report={report} selection={filters({ days: "30" })} />);
  for (const label of [
    "↑ 50.0%",
    "No change",
    "↓ 50.0%",
    "↑ 25.0 pp",
    "From zero",
    "Jan 8 – Jan 14",
  ])
    expect(screen.getByText(label)).toBeTruthy();
});

it("renders private contacts as text and archives without changing feedback", async () => {
  const id = crypto.randomUUID();
  vi.mocked(updateContact).mockResolvedValue(true);
  vi.mocked(updateFeedback).mockClear();
  render(
    <DashboardView
      report={empty}
      selection={filters({ category: "problem" })}
      contacts={{
        items: [
          {
            id,
            name: "Ada",
            email: "ada+jobs@example.org",
            message: "<b>Contact inquiry</b>",
            status: "unread",
            at: new Date(empty.end),
          },
        ],
        unread: 1,
        status: "inbox",
        page: 1,
        more: true,
      }}
    />,
  );
  expect(screen.getByText("<b>Contact inquiry</b>")).toBeTruthy();
  expect(screen.getByText("ada+jobs@example.org").getAttribute("href")).toBe(
    "mailto:ada%2Bjobs@example.org",
  );
  expect(screen.getByText("Next").getAttribute("href")).toContain(
    "contactPage=2#contacts",
  );
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Archive" }));
  expect(updateContact).toHaveBeenCalledWith(id, "archived");
  expect(updateFeedback).not.toHaveBeenCalled();
});
