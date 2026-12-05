import { describe, expect, it } from "vitest";
import {
  getClientIp,
  getRateLimitConfig,
  isJsonContentType,
  parseWebhookUrl,
} from "@/features/recruiter/contact-server";

describe("parseWebhookUrl", () => {
  it("accepts https URLs", () => {
    expect(parseWebhookUrl("https://hook.example/contact")?.href).toBe(
      "https://hook.example/contact",
    );
    expect(parseWebhookUrl("  https://hook.example/x  ")).not.toBeNull();
  });

  it("rejects missing, malformed and unsupported-protocol values", () => {
    expect(parseWebhookUrl(undefined)).toBeNull();
    expect(parseWebhookUrl("")).toBeNull();
    expect(parseWebhookUrl("not a url")).toBeNull();
    expect(parseWebhookUrl("ftp://hook.example/x")).toBeNull();
    expect(parseWebhookUrl("file:///etc/passwd")).toBeNull();
    expect(parseWebhookUrl("javascript:alert(1)")).toBeNull();
  });

  it("allows plain http only for loopback hosts", () => {
    expect(parseWebhookUrl("http://localhost:3000/hook")).not.toBeNull();
    expect(parseWebhookUrl("http://127.0.0.1/hook")).not.toBeNull();
    expect(parseWebhookUrl("http://hook.example/x")).toBeNull();
  });

  it("rejects URLs that embed credentials", () => {
    expect(parseWebhookUrl("https://user:pass@hook.example/x")).toBeNull();
  });
});

describe("getRateLimitConfig", () => {
  it("defaults to 5 messages per 10 minutes", () => {
    expect(getRateLimitConfig({})).toEqual({ max: 5, windowMs: 600_000 });
  });

  it("reads configured values", () => {
    expect(
      getRateLimitConfig({
        CONTACT_RATE_LIMIT_MAX: "2",
        CONTACT_RATE_LIMIT_WINDOW_SECONDS: "30",
      }),
    ).toEqual({ max: 2, windowMs: 30_000 });
  });

  it("falls back to defaults for invalid values", () => {
    expect(
      getRateLimitConfig({
        CONTACT_RATE_LIMIT_MAX: "0",
        CONTACT_RATE_LIMIT_WINDOW_SECONDS: "abc",
      }),
    ).toEqual({ max: 5, windowMs: 600_000 });
    expect(getRateLimitConfig({ CONTACT_RATE_LIMIT_MAX: "-3" }).max).toBe(5);
    expect(getRateLimitConfig({ CONTACT_RATE_LIMIT_MAX: "2.5" }).max).toBe(5);
  });
});

describe("getClientIp", () => {
  const headers = (init: Record<string, string>) => new Headers(init);

  it("ignores every forwarding header when no proxy is trusted", () => {
    expect(
      getClientIp(
        headers({
          "x-forwarded-for": "203.0.113.9",
          "x-real-ip": "203.0.113.9",
          "cf-connecting-ip": "203.0.113.9",
        }),
        {},
      ),
    ).toBe("unknown");
  });

  it("trusts x-real-ip on Vercel and ignores a spoofable x-forwarded-for", () => {
    expect(
      getClientIp(
        headers({ "x-real-ip": "203.0.113.5", "x-forwarded-for": "1.2.3.4" }),
        { VERCEL: "1" },
      ),
    ).toBe("203.0.113.5");
  });

  it("uses the header the operator names, and only that header", () => {
    const env = { CONTACT_TRUSTED_IP_HEADER: "CF-Connecting-IP" };

    expect(
      getClientIp(
        headers({ "cf-connecting-ip": "198.51.100.4", "x-real-ip": "1.2.3.4" }),
        env,
      ),
    ).toBe("198.51.100.4");
  });

  it("takes the last entry of a comma list (the trusted proxy's append)", () => {
    expect(
      getClientIp(headers({ "x-forwarded-for": "6.6.6.6, 198.51.100.9" }), {
        CONTACT_TRUSTED_IP_HEADER: "x-forwarded-for",
      }),
    ).toBe("198.51.100.9");
  });

  it("supports IPv6 and rejects values that are not IP addresses", () => {
    const env = { VERCEL: "1" };

    expect(getClientIp(headers({ "x-real-ip": "2001:DB8::1" }), env)).toBe(
      "2001:db8::1",
    );
    expect(getClientIp(headers({ "x-real-ip": "not-an-ip" }), env)).toBe(
      "unknown",
    );
    expect(getClientIp(headers({}), env)).toBe("unknown");
  });
});

describe("isJsonContentType", () => {
  it("accepts the exact media type, ignoring parameters and case", () => {
    expect(isJsonContentType("application/json")).toBe(true);
    expect(isJsonContentType("application/json; charset=utf-8")).toBe(true);
    expect(isJsonContentType("  APPLICATION/JSON ")).toBe(true);
  });

  it("rejects look-alikes and missing values", () => {
    expect(isJsonContentType(null)).toBe(false);
    expect(isJsonContentType("")).toBe(false);
    expect(isJsonContentType("application/jsonx")).toBe(false);
    expect(isJsonContentType("application/json-patch+json")).toBe(false);
    expect(isJsonContentType("text/plain; application/json")).toBe(false);
  });
});
