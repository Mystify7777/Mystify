import { afterEach, beforeEach, it, expect, vi } from "vitest";
import { getServerSession } from "next-auth";
import { updateContact, updateFeedback } from "./update";
import {
  contactInbox,
  setContactStatus,
  ownerReport,
  setFeedbackStatus,
} from "@mystify/insights/dashboard";
import { readDashboard } from "./access";
import { ownerAuth, ownerSession } from "./auth";
import { filters } from "./model";

vi.mock("server-only", () => ({}));
vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("@mystify/insights/dashboard", () => ({
  ownerReport: vi.fn(),
  contactInbox: vi.fn(),
  setContactStatus: vi.fn(),
  setFeedbackStatus: vi.fn(),
}));
const query = filters({});
beforeEach(() => {
  vi.stubEnv("NEXTAUTH_URL", "https://portfolio.test");
  vi.stubEnv("NEXTAUTH_SECRET", "x".repeat(48));
  vi.stubEnv("GITHUB_CLIENT_ID", "fake-client");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "fake-secret");
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

it("fails closed on absent, weak or insecure configuration", async () => {
  vi.stubEnv("NEXTAUTH_URL", "http://portfolio.test");
  expect(ownerAuth()).toBeNull();
  vi.stubEnv("NEXTAUTH_URL", "https://portfolio.test");
  vi.stubEnv("NEXTAUTH_SECRET", "short");
  expect(ownerAuth()).toBeNull();
  vi.stubEnv("GITHUB_CLIENT_SECRET", "");
  expect(await readDashboard(query)).toEqual({ state: "unconfigured" });
  expect(getServerSession).not.toHaveBeenCalled();
  expect(contactInbox).not.toHaveBeenCalled();
  expect(ownerReport).not.toHaveBeenCalled();
});

it("only accepts the verified GitHub account and never trusts a browser update", () => {
  const { callbacks } = ownerAuth()!;
  const check = (provider: string, id: string) =>
    callbacks.signIn({
      account: { provider, providerAccountId: id, type: "oauth" },
      user: { id, name: "Mystify7777" },
    });
  expect(check("github", "80870997")).toBe(true);
  expect(check("github", "123")).toBe(false);
  expect(check("other", "80870997")).toBe(false);
  const session = { expires: "later" };
  const valid = {
    provider: "github",
    sub: "80870997",
    until: Date.now() + 10000,
  };
  expect(ownerSession(callbacks.session({ session, token: valid }))).toBe(true);
  for (const token of [
    { ...valid, until: Date.now() - 1 },
    { ...valid, provider: "other" },
    { ...valid, sub: "999" },
  ]) {
    expect(ownerSession(callbacks.session({ session, token }))).toBe(false);
  }
});

it("does not run either private query for anonymous or non-owner requests", async () => {
  for (const session of [
    null,
    { user: { name: "Mystify7777" } },
    { ownerId: "1234" },
  ]) {
    vi.mocked(getServerSession).mockResolvedValueOnce(session);
    expect(await readDashboard(query, query)).toEqual({ state: "locked" });
  }
  expect(ownerReport).not.toHaveBeenCalled();
});

it("loads data after authorization and redacts storage failures", async () => {
  vi.mocked(getServerSession).mockResolvedValue({ ownerId: "80870997" });
  vi.mocked(ownerReport).mockRejectedValue(
    new Error("private database details"),
  );
  expect(await readDashboard(query)).toEqual({ state: "unavailable" });
  expect(ownerReport).toHaveBeenCalledWith(query);
});

it("accepts only fixed periods, categories and bounded page numbers", () => {
  expect(filters({ days: "99", category: ["all"], page: "-1" })).toEqual({
    days: 7,
    category: "all",
    status: "inbox",
    page: 1,
  });
  expect(filters({ days: "30", category: "problem", page: "2" })).toEqual({
    days: 30,
    category: "problem",
    status: "inbox",
    page: 2,
  });
});

it("only permits owner updates to valid feedback statuses", async () => {
  const id = crypto.randomUUID();
  for (const session of [null, { ownerId: "123" }]) {
    vi.mocked(getServerSession).mockResolvedValueOnce(session);
    expect(await updateFeedback(id, "archived")).toBe(false);
  }
  vi.mocked(getServerSession).mockResolvedValue({ ownerId: "80870997" });
  expect(await updateFeedback("oops", "reviewed")).toBe(false);
  expect(await updateFeedback(id, "delete")).toBe(false);
  expect(setFeedbackStatus).not.toHaveBeenCalled();
  vi.mocked(setFeedbackStatus).mockResolvedValueOnce(true);
  expect(await updateFeedback(id, "reviewed")).toBe(true);
  expect(setFeedbackStatus).toHaveBeenCalledExactlyOnceWith(id, "reviewed");
});

it("gates private contact reads and updates independently of feedback", async () => {
  const id = crypto.randomUUID();
  vi.mocked(getServerSession).mockResolvedValueOnce({ ownerId: "123" });
  expect(await updateContact(id, "reviewed")).toBe(false);
  expect(setContactStatus).not.toHaveBeenCalled();
  vi.mocked(getServerSession).mockResolvedValue({ ownerId: "80870997" });
  vi.mocked(contactInbox).mockRejectedValue(new Error("private"));
  expect(await readDashboard(query, query)).toMatchObject({
    state: "ready",
    inbox: null,
  });
  expect(contactInbox).toHaveBeenCalledWith("inbox", 1);
  vi.mocked(setContactStatus).mockResolvedValueOnce(true);
  expect(await updateContact(id, "archived")).toBe(true);
  expect(setFeedbackStatus).not.toHaveBeenCalled();
});
