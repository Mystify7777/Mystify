import { describe, expect, it, vi } from "vitest";
import {
  CONTACT_LIMITS,
  isHoneypotTripped,
  submitContact,
  validateContactInput,
} from "@/features/recruiter/contact";

const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "We would like to talk about a role.",
};

describe("validateContactInput", () => {
  it("accepts and trims a valid message", () => {
    const result = validateContactInput({ ...valid, name: "  Ada  " });

    expect(result).toEqual({ ok: true, value: { ...valid, name: "Ada" } });
  });

  it("reports every invalid field", () => {
    const result = validateContactInput({
      name: "",
      email: "nope",
      message: "hi",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual([
        "email",
        "message",
        "name",
      ]);
    }
  });

  it("enforces length limits", () => {
    const long = validateContactInput({
      ...valid,
      message: "x".repeat(CONTACT_LIMITS.messageMax + 1),
    });

    expect(long.ok).toBe(false);
  });

  it("treats non-object and non-string input as empty", () => {
    expect(validateContactInput(null).ok).toBe(false);
    expect(validateContactInput({ name: 1, email: 2, message: 3 }).ok).toBe(
      false,
    );
  });
});

describe("isHoneypotTripped", () => {
  it("detects a filled honeypot only", () => {
    expect(isHoneypotTripped({ ...valid, website: "http://spam" })).toBe(true);
    expect(isHoneypotTripped({ ...valid, website: "  " })).toBe(false);
    expect(isHoneypotTripped({ ...valid })).toBe(false);
    expect(isHoneypotTripped(null)).toBe(false);
  });
});

describe("submitContact", () => {
  const respond = (status: number, body: unknown = {}) =>
    vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify(body), { status }),
      ) as unknown as typeof fetch;

  it("maps responses to honest statuses", async () => {
    expect(await submitContact(valid, respond(200))).toEqual({
      status: "sent",
    });
    expect(await submitContact(valid, respond(503))).toEqual({
      status: "unavailable",
    });
    expect(await submitContact(valid, respond(429))).toEqual({
      status: "rate_limited",
    });
    expect(await submitContact(valid, respond(413))).toEqual({
      status: "failed",
    });
    expect(await submitContact(valid, respond(502))).toEqual({
      status: "failed",
    });
    expect(
      await submitContact(valid, respond(422, { errors: { email: "bad" } })),
    ).toEqual({ status: "invalid", errors: { email: "bad" } });
  });

  it("reports a network failure as failed, never as sent", async () => {
    const failing = vi.fn().mockRejectedValue(new Error("offline"));

    expect(
      await submitContact(valid, failing as unknown as typeof fetch),
    ).toEqual({ status: "failed" });
  });
});
