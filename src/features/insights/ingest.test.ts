import { getServerSession } from "next-auth";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as activity } from "@/app/api/analytics/route";
import { POST as feedback } from "@/app/api/feedback/route";
import { saveActivity, saveFeedback } from "@mystify/insights/server";

vi.mock("server-only", () => ({}));
vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("@mystify/insights/server", () => ({
  saveActivity: vi.fn(),
  saveFeedback: vi.fn(),
}));
beforeEach(() => {
  vi.stubEnv("INSIGHTS_ENABLED", "true");
  vi.stubEnv("INSIGHTS_DATABASE_URL", "test");
  vi.stubEnv("CONTACT_TRUSTED_IP_HEADER", "x-real-ip");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

const hit = {
  eventId: crypto.randomUUID(),
  visitorId: crypto.randomUUID(),
  mode: "explorer",
  surface: "project-detail",
  projectId: "cybershield",
  activeMs: 5000,
};
const note = {
  submissionId: crypto.randomUUID(),
  mode: "engineer",
  category: "problem",
  message: "   Test   ",
};
function request(value: unknown, extra: Record<string, string> = {}) {
  return new Request("https://portfolio.test/api", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://portfolio.test",
      ...extra,
    },
    body: JSON.stringify(value),
  });
}

it("is disabled without configuration", async () => {
  vi.stubEnv("INSIGHTS_DATABASE_URL", "");
  expect((await feedback(request(note))).status).toBe(503);
  expect(saveFeedback).not.toHaveBeenCalled();
});

it("rejects cross-origin posts, tracking opt-outs, wrong media, large bodies and private fields", async () => {
  expect(
    (await activity(request(hit, { origin: "https://other.test" }))).status,
  ).toBe(403);
  expect((await activity(request(hit, { "sec-gpc": "1" }))).status).toBe(403);
  expect(
    (await activity(request(hit, { "content-type": "text/plain" }))).status,
  ).toBe(415);
  expect((await activity(request("x".repeat(2000)))).status).toBe(413);
  for (const bad of [
    { activeMs: 30001 },
    { activeMs: -1 },
    { surface: "made-up" },
    { mode: "unknown" },
    { projectId: "missing" },
    { visitorId: "email" },
    { message: "private" },
  ]) {
    expect((await activity(request({ ...hit, ...bad }))).status).toBe(422);
  }
  expect(saveActivity).not.toHaveBeenCalled();
});

it("persists validated events and deliberately separate feedback", async () => {
  expect((await activity(request(hit))).status).toBe(200);
  expect(saveActivity).toHaveBeenCalledWith(hit);
  expect(
    (await feedback(request({ ...note, visitorId: hit.visitorId }))).status,
  ).toBe(422);
  expect((await feedback(request({ ...note, message: "  " }))).status).toBe(
    422,
  );
  expect((await feedback(request(note))).status).toBe(200);
  expect(saveFeedback).toHaveBeenCalledExactlyOnceWith({
    ...note,
    message: "Test",
  });
});

it("never confirms a failed write or exposes provider errors", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(saveFeedback).mockRejectedValueOnce(new Error("private details"));
  const response = await feedback(request(note));
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "unavailable" });
});

it("limits repeated submissions", async () => {
  const send = () => feedback(request(note, { "x-real-ip": "127.0.0.3" }));
  for (let i = 0; i < 5; i++) expect((await send()).status).toBe(200);
  expect((await send()).status).toBe(429);
});

it("uses the original Host when Next normalizes the loopback URL", async () => {
  const req = new Request("http://localhost:3487/api/analytics", {
    method: "POST",
    headers: {
      host: "127.0.0.1:3487",
      origin: "http://127.0.0.1:3487",
      "content-type": "application/json",
    },
    body: JSON.stringify(hit),
  });
  expect((await activity(req)).status).toBe(200);
});

it("skips authenticated owner activity while accepting feedback and signed-out visits", async () => {
  vi.stubEnv("NEXTAUTH_URL", "https://portfolio.test");
  vi.stubEnv("NEXTAUTH_SECRET", "x".repeat(48));
  vi.stubEnv("GITHUB_CLIENT_ID", "test");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "test");
  const headers = { cookie: "next-auth.session-token=test" };
  vi.mocked(getServerSession)
    .mockResolvedValueOnce({ ownerId: "80870997" })
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ ownerId: "123" });
  expect(await (await activity(request(hit, headers))).json()).toEqual({
    ok: true,
  });
  expect(saveActivity).not.toHaveBeenCalled();
  expect((await feedback(request(note, headers))).status).toBe(200);
  expect(saveFeedback).toHaveBeenCalledOnce();
  expect(getServerSession).toHaveBeenCalledOnce();
  for (let i = 0; i < 2; i++) await activity(request(hit, headers));
  expect(saveActivity).toHaveBeenCalledTimes(2);
  await activity(request(hit));
  expect(getServerSession).toHaveBeenCalledTimes(3);
  expect(saveActivity).toHaveBeenCalledTimes(3);
});
