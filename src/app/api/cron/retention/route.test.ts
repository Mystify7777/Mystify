import { afterEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  connect: vi.fn(),
  query: vi.fn(),
  end: vi.fn(),
}));
vi.mock("pg", () => ({
  Client: class {
    connect = mocks.connect;
    query = mocks.query;
    end = mocks.end;
  },
}));
import { GET } from "./route";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});
it("denies unauthenticated callers before opening the database", async () => {
  vi.stubEnv("CRON_SECRET", "test-secret");
  expect(
    (await GET(new Request("https://example.org/api/cron/retention"))).status,
  ).toBe(401);
  expect(mocks.connect).not.toHaveBeenCalled();
});
it("runs the restricted retention function for the scheduled caller", async () => {
  vi.stubEnv("CRON_SECRET", "test-secret");
  vi.stubEnv("INSIGHTS_RETENTION_URL", "postgresql://example.org/test");
  mocks.end.mockResolvedValue(undefined);
  const request = new Request("https://example.org/api/cron/retention", {
    headers: { authorization: "Bearer test-secret" },
  });
  expect((await GET(request)).status).toBe(200);
  expect(mocks.query).toHaveBeenCalledExactlyOnceWith(
    "SELECT insights.prune_expired()",
  );
  expect(mocks.end).toHaveBeenCalledOnce();
});
it("returns a safe failure and closes the connection", async () => {
  vi.stubEnv("CRON_SECRET", "test-secret");
  vi.stubEnv("INSIGHTS_RETENTION_URL", "postgresql://example.org/test");
  mocks.connect.mockRejectedValue(new Error("private database details"));
  mocks.end.mockResolvedValue(undefined);
  const result = await GET(
    new Request("https://example.org/api/cron/retention", {
      headers: { authorization: "Bearer test-secret" },
    }),
  );
  expect(result.status).toBe(503);
  expect(await result.text()).not.toContain("private database details");
  expect(mocks.end).toHaveBeenCalledOnce();
});
