import { saveContact } from "@mystify/insights/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/contact/route";
import {
  CONTACT_MAX_BODY_BYTES,
  CONTACT_UPSTREAM_TIMEOUT_MS,
  resetContactRateLimiter,
} from "@/features/recruiter/contact-server";

vi.mock("@mystify/insights/server", () => ({ saveContact: vi.fn() }));
const WEBHOOK = "https://hook.example/contact";
const valid = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  message: "We would like to talk about a role.",
};

const post = (
  body: unknown,
  headers: Record<string, string> = {},
  init: RequestInit = {},
) =>
  POST(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
      ...init,
    }),
  );

const upstreamOk = () =>
  vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(() => Promise.resolve(new Response("{}")));

beforeEach(() => {
  resetContactRateLimiter();
  vi.stubEnv("CONTACT_DELIVERY", "webhook");
  vi.mocked(saveContact).mockReset();
  vi.stubEnv("CONTACT_WEBHOOK_URL", WEBHOOK);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("POST /api/contact: configuration", () => {
  it("answers 503 not_configured when no webhook is set", async () => {
    vi.stubEnv("CONTACT_WEBHOOK_URL", "");
    const upstream = upstreamOk();

    const response = await post(valid);

    expect(response.status).toBe(503);
    expect((await response.json()).error).toBe("not_configured");
    expect(upstream).not.toHaveBeenCalled();
  });

  it.each([
    ["an unsupported protocol", "ftp://hook.example/x"],
    ["plain http to a public host", "http://hook.example/x"],
    ["a malformed value", "not a url"],
    ["embedded credentials", "https://user:pw@hook.example/x"],
  ])(
    "answers 503 invalid_config for %s and never calls it",
    async (_, value) => {
      vi.stubEnv("CONTACT_WEBHOOK_URL", value);
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      const upstream = upstreamOk();

      const response = await post(valid);

      expect(response.status).toBe(503);
      expect((await response.json()).error).toBe("invalid_config");
      expect(upstream).not.toHaveBeenCalled();
    },
  );
});

describe("POST /api/contact: request handling", () => {
  it("rejects a non-JSON content type", async () => {
    const upstream = upstreamOk();

    const response = await post("name=a", {
      "content-type": "application/x-www-form-urlencoded",
    });

    expect(response.status).toBe(415);
    expect(upstream).not.toHaveBeenCalled();
  });

  it.each([
    "application/json",
    "application/json; charset=utf-8",
    "Application/JSON",
  ])("accepts the exact media type %s", async (contentType) => {
    upstreamOk();

    const response = await post(valid, { "content-type": contentType });

    expect(response.status).toBe(200);
  });

  it.each([
    "application/jsonx",
    "application/json-patch+json",
    "text/plain; application/json",
    "text/plain",
  ])("rejects the look-alike content type %s", async (contentType) => {
    const upstream = upstreamOk();

    const response = await post(valid, { "content-type": contentType });

    expect(response.status).toBe(415);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("answers 400 when the request stream fails mid-read, without throwing", async () => {
    const upstream = upstreamOk();
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.error(new Error("client disconnected"));
      },
    });

    const response = await POST(
      new Request("http://localhost/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: stream,
        duplex: "half",
      } as RequestInit),
    );

    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("unreadable_body");
    expect(upstream).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    expect((await post("{not json")).status).toBe(400);
  });

  it("rejects invalid input with field errors", async () => {
    const response = await post({ ...valid, email: "nope" });

    expect(response.status).toBe(422);
    expect((await response.json()).errors.email).toBeTruthy();
  });

  it("silently drops honeypot submissions without forwarding", async () => {
    const upstream = upstreamOk();

    const response = await post({ ...valid, website: "http://spam" });

    expect(response.status).toBe(200);
    expect(upstream).not.toHaveBeenCalled();
  });
});

describe("POST /api/contact: body size", () => {
  it("rejects a declared oversized body before reading it", async () => {
    const upstream = upstreamOk();

    const response = await post(valid, {
      "content-length": String(CONTACT_MAX_BODY_BYTES + 1),
    });

    expect(response.status).toBe(413);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("rejects a streamed body that exceeds the limit in real bytes", async () => {
    const upstream = upstreamOk();
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        controller.enqueue(new Uint8Array(4096));
        if (pulled >= 1000) controller.close();
      },
    });

    const response = await POST(
      new Request("http://localhost/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: stream,
        duplex: "half",
      } as RequestInit),
    );

    expect(response.status).toBe(413);
    expect(pulled).toBeLessThan(20);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("measures bytes, so multi-byte text cannot slip under a character count", async () => {
    // 9,000 two-byte characters = 18,000 bytes > limit, though only 9,000 chars.
    const response = await post(
      JSON.stringify({ ...valid, message: "é".repeat(9000) }),
    );

    expect(response.status).toBe(413);
  });
});

describe("POST /api/contact: rate limiting", () => {
  beforeEach(() => {
    vi.stubEnv("CONTACT_RATE_LIMIT_MAX", "2");
    vi.stubEnv("VERCEL", "1");
  });

  it("answers 429 with Retry-After after the configured number of requests", async () => {
    upstreamOk();
    const ip = { "x-real-ip": "203.0.113.7" };

    expect((await post(valid, ip)).status).toBe(200);
    expect((await post(valid, ip)).status).toBe(200);
    const limited = await post(valid, ip);

    expect(limited.status).toBe(429);
    expect((await limited.json()).error).toBe("rate_limited");
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  it("limits each client address separately", async () => {
    upstreamOk();

    await post(valid, { "x-real-ip": "203.0.113.7" });
    await post(valid, { "x-real-ip": "203.0.113.7" });

    expect((await post(valid, { "x-real-ip": "203.0.113.7" })).status).toBe(
      429,
    );
    expect((await post(valid, { "x-real-ip": "203.0.113.8" })).status).toBe(
      200,
    );
  });

  it("does not let a spoofed x-forwarded-for buy extra attempts on Vercel", async () => {
    upstreamOk();
    const attempt = (spoof: string) =>
      post(valid, { "x-real-ip": "203.0.113.7", "x-forwarded-for": spoof });

    await attempt("1.1.1.1");
    await attempt("2.2.2.2");

    expect((await attempt("3.3.3.3")).status).toBe(429);
  });

  it("fails safe off-platform: with no trusted header, forged addresses share one bucket", async () => {
    vi.stubEnv("VERCEL", "");
    upstreamOk();
    const attempt = (spoof: string) =>
      post(valid, { "x-forwarded-for": spoof, "x-real-ip": spoof });

    await attempt("1.1.1.1");
    await attempt("2.2.2.2");

    expect((await attempt("3.3.3.3")).status).toBe(429);
  });

  it("honors an operator-configured trusted header", async () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("CONTACT_TRUSTED_IP_HEADER", "cf-connecting-ip");
    upstreamOk();

    await post(valid, { "cf-connecting-ip": "198.51.100.1" });
    await post(valid, { "cf-connecting-ip": "198.51.100.1" });

    expect(
      (await post(valid, { "cf-connecting-ip": "198.51.100.1" })).status,
    ).toBe(429);
    expect(
      (await post(valid, { "cf-connecting-ip": "198.51.100.2" })).status,
    ).toBe(200);
  });

  it("counts rejected attempts too, so invalid spam is throttled", async () => {
    const ip = { "x-real-ip": "203.0.113.7" };

    await post({ ...valid, email: "bad" }, ip);
    await post({ ...valid, email: "bad" }, ip);

    expect((await post(valid, ip)).status).toBe(429);
  });
});

describe("POST /api/contact: delivery", () => {
  it("forwards a valid message and reports success", async () => {
    const upstream = upstreamOk();

    const response = await post(valid);

    expect(response.status).toBe(200);
    expect(upstream).toHaveBeenCalledOnce();
    const [url, init] = upstream.mock.calls[0];
    expect(String(url)).toBe(WEBHOOK);
    expect(JSON.parse(String(init?.body))).toMatchObject(valid);
  });

  describe("upstream response body", () => {
    const withBody = (status: number, cancel: () => void) =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode("{}"));
          },
          cancel,
        }),
        { status },
      );

    it("is released after a successful delivery", async () => {
      const cancel = vi.fn();
      vi.spyOn(globalThis, "fetch").mockResolvedValue(withBody(200, cancel));

      expect((await post(valid)).status).toBe(200);
      expect(cancel).toHaveBeenCalledOnce();
    });

    it("is released after a failed delivery", async () => {
      const cancel = vi.fn();
      vi.spyOn(globalThis, "fetch").mockResolvedValue(withBody(500, cancel));

      expect((await post(valid)).status).toBe(502);
      expect(cancel).toHaveBeenCalledOnce();
    });

    it("never changes the outcome if releasing the body itself fails", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        withBody(200, () => {
          throw new Error("cancel failed");
        }),
      );

      expect((await post(valid)).status).toBe(200);
    });
  });

  it("reports an upstream error status as 502, never as success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("{}", { status: 500 }),
    );

    expect((await post(valid)).status).toBe(502);
  });

  it("reports a network failure as 502", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));

    expect((await post(valid)).status).toBe(502);
  });

  it("does not follow upstream redirects and treats them as failed delivery", async () => {
    const upstream = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "https://elsewhere.example/steal" },
      }),
    );

    const response = await post(valid);

    expect(response.status).toBe(502);
    expect(upstream).toHaveBeenCalledOnce();
    expect(upstream.mock.calls[0][1]?.redirect).toBe("manual");
  });

  it("aborts a hung upstream after the timeout and reports 502", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    vi.spyOn(globalThis, "fetch").mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          signal = init?.signal ?? undefined;
          signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );

    const pending = post(valid);
    await vi.advanceTimersByTimeAsync(0);
    expect(signal?.aborted).toBe(false);

    await vi.advanceTimersByTimeAsync(CONTACT_UPSTREAM_TIMEOUT_MS);

    expect(signal?.aborted).toBe(true);
    expect((await pending).status).toBe(502);
  });
});

describe("private contact inbox", () => {
  beforeEach(() => {
    vi.stubEnv("CONTACT_DELIVERY", "inbox");
    vi.stubEnv("INSIGHTS_DATABASE_URL", "writer");
    vi.stubEnv("INSIGHTS_READER_URL", "reader");
  });
  it("requires a submission ID, stores trimmed fields only and bypasses webhook", async () => {
    const send = upstreamOk();
    const submissionId = crypto.randomUUID();
    expect((await post(valid)).status).toBe(400);
    expect(
      (
        await post({
          ...valid,
          submissionId,
          name: " Ada Lovelace ",
          extra: true,
        })
      ).status,
    ).toBe(200);
    expect(saveContact).toHaveBeenCalledExactlyOnceWith(submissionId, valid);
    expect(send).not.toHaveBeenCalled();
  });
  it("never forwards or claims success on configuration and storage errors", async () => {
    const send = upstreamOk();
    vi.mocked(saveContact).mockRejectedValue(new Error("private"));
    const response = await post({
      ...valid,
      submissionId: crypto.randomUUID(),
    });
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private");
    vi.stubEnv("INSIGHTS_READER_URL", "");
    expect((await post(valid)).status).toBe(503);
    expect(send).not.toHaveBeenCalled();
  });
});
