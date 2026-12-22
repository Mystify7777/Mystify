import { beforeEach, expect, it, vi } from "vitest";
import { getServerSession } from "next-auth";
import { exportFeedback, exportMetrics } from "@mystify/insights/dashboard";
import { GET } from "@/app/owner/export/route";
vi.mock("server-only", () => ({}));
vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("@mystify/insights/dashboard", () => ({
  exportFeedback: vi.fn(),
  exportMetrics: vi.fn(),
}));
vi.mock("./auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./auth")>()),
  ownerAuth: () => ({}),
}));

const request = (query: string) =>
  GET(new Request("https://portfolio.test/owner/export?" + query));
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getServerSession).mockResolvedValue({ ownerId: "80870997" });
});
it("denies anonymous and non-owner downloads before database reads", async () => {
  for (const session of [null, { ownerId: "other" }]) {
    vi.mocked(getServerSession).mockResolvedValue(session);
    for (const kind of ["feedback", "analytics", "projects", "modes", "apps"]) {
      const res = await request("kind=" + kind);
      expect(res.status).toBe(401);
      expect(res.headers.get("cache-control")).toContain("no-store");
    }
  }
  expect(exportMetrics).not.toHaveBeenCalled();
  expect(exportFeedback).not.toHaveBeenCalled();
});
it("rejects unsupported filters and hides database errors", async () => {
  for (const params of [
    "kind=unknown",
    "kind=projects&mode=other",
    "kind=feedback&category=bad",
    "kind=feedback&status=invalid",
    "kind=analytics&days=60",
  ]) {
    expect((await request(params)).status).toBe(400);
  }
  vi.mocked(exportMetrics).mockRejectedValueOnce(
    new Error("private database details"),
  );
  const res = await request("kind=analytics");
  expect(res.status).toBe(503);
  expect(await res.text()).not.toContain("private");
});
it("protects text cells and quotes commas, multiline messages and unicode", async () => {
  const messages = ["  =1+1", "@test", "-1", "+2", "\ttext", 'Hi, "there"\n☀'];
  vi.mocked(exportFeedback).mockResolvedValue(
    messages.map((message) => ({
      at: new Date(0),
      message,
      status: "archived",
      mode: "explorer",
      category: "problem",
    })),
  );
  const res = await request("kind=feedback&status=archived&category=problem");
  expect(res.headers.get("content-disposition")).toContain("attachment;");
  expect(res.headers.get("cache-control")).toContain("no-store");
  expect(res.headers.get("content-type")).toContain("text/csv");
  const body = await res.text();
  for (const m of messages.slice(0, -1))
    expect(body).toContain("\"'" + m + '"');
  expect(body).toContain('"Hi, ""there""\n☀"\r\n');
  expect(exportFeedback).toHaveBeenCalledWith(
    expect.objectContaining({ category: "problem", status: "archived" }),
    expect.any(Date),
  );
});
it("exports period and daily metrics and isolates the requested mode", async () => {
  const base = { visits: 4, browsers: 2, returningBrowsers: 1, ms: 5000 };
  vi.mocked(exportMetrics).mockResolvedValue({
    start: "2026-01-01",
    end: "2026-01-07",
    metrics: [
      { ...base, dimension: "overview", label: "all" },
      { ...base, dimension: "daily", label: "2026-01-02" },
      { ...base, dimension: "mode", label: "engineer" },
      { ...base, dimension: "mode_project", label: "engineer/test-project" },
      { ...base, dimension: "mode_project", label: "explorer/other-project" },
      { ...base, dimension: "surface", label: "desktop" },
    ],
  });
  const read = async (query: string) => (await request("kind=" + query)).text();
  const analytics = await read("analytics&days=7");
  expect(analytics.trim().split("\r\n")).toHaveLength(9);
  expect(analytics).toContain('"2026-01-02",4,2,2,5,1.25,1,1,50');
  expect(await read("modes")).toContain('"engineer",4,2,2,5,1.25,100');
  expect(await read("apps")).toContain('"desktop"');
  const projects = await read("projects&days=14&mode=engineer");
  expect(projects).toContain("test-project");
  expect(projects).not.toContain("other-project");
  expect(exportMetrics).toHaveBeenCalledWith(14, expect.any(Date));
});
