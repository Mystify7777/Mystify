import { describe, expect, it } from "vitest";
import { readBodyWithLimit } from "@/lib/bounded-body";

const post = (body: BodyInit | null, headers: Record<string, string> = {}) =>
  new Request("http://localhost/x", { method: "POST", body, headers });

describe("readBodyWithLimit", () => {
  it("returns the text of a body within the limit", async () => {
    expect(await readBodyWithLimit(post('{"a":1}'), 100)).toEqual({
      ok: true,
      text: '{"a":1}',
    });
  });

  it("treats a missing body as empty", async () => {
    expect(await readBodyWithLimit(post(null), 100)).toEqual({
      ok: true,
      text: "",
    });
  });

  it("counts bytes rather than characters", async () => {
    // "ééééé" is 5 characters but 10 bytes in UTF-8.
    expect((await readBodyWithLimit(post("ééééé"), 10)).ok).toBe(true);
    expect(await readBodyWithLimit(post("ééééé"), 9)).toEqual({
      ok: false,
      reason: "too_large",
    });
  });

  it("rejects early on an oversized Content-Length without reading", async () => {
    const stream = new ReadableStream();
    const request = new Request("http://localhost/x", {
      method: "POST",
      body: stream,
      headers: { "content-length": "999999" },
      duplex: "half",
    } as RequestInit);

    expect(await readBodyWithLimit(request, 1000)).toEqual({
      ok: false,
      reason: "too_large",
    });
    expect(request.bodyUsed).toBe(false);
  });

  it("stops reading a streamed body that lies about, or omits, its length", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        controller.enqueue(new Uint8Array(1024));
        if (pulled >= 1000) controller.close();
      },
    });
    const request = new Request("http://localhost/x", {
      method: "POST",
      body: stream,
      duplex: "half",
    } as RequestInit);

    expect(await readBodyWithLimit(request, 4096)).toEqual({
      ok: false,
      reason: "too_large",
    });
    // It cancelled long before consuming the whole stream.
    expect(pulled).toBeLessThan(20);
  });

  it("reports a stream that fails mid-read as unreadable instead of throwing", async () => {
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.error(new Error("client disconnected"));
      },
    });
    const request = new Request("http://localhost/x", {
      method: "POST",
      body: stream,
      duplex: "half",
    } as RequestInit);

    expect(await readBodyWithLimit(request, 1000)).toEqual({
      ok: false,
      reason: "unreadable",
    });
  });

  it("accepts a body of exactly the limit", async () => {
    expect((await readBodyWithLimit(post("x".repeat(64)), 64)).ok).toBe(true);
    expect((await readBodyWithLimit(post("x".repeat(65)), 64)).ok).toBe(false);
  });
});
