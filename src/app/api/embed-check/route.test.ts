import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/embed-check/route";

const get = (query: string) =>
  GET(new Request(`https://portfolio.example/api/embed-check${query}`));

const respond = (headers: Record<string, string>, url?: string) => {
  const response = new Response("<html></html>", { headers });
  if (url) Object.defineProperty(response, "url", { value: url });
  return response;
};

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/embed-check", () => {
  it("asks for a project, and only a project the registry has a site for", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    expect((await get("")).status).toBe(400);
    expect((await get("?project=nope")).status).toBe(404);
    // A URL is never accepted, so nothing else can be reached through here.
    expect((await get("?project=https%3A%2F%2Fevil.example")).status).toBe(404);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("reports a site that forbids framing, and why", async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(respond({ "x-frame-options": "DENY" }));
    vi.stubGlobal("fetch", fetchSpy);

    const response = await get("?project=aquaveda-v2");

    expect(await response.json()).toEqual({
      embeddable: false,
      reason: "X-Frame-Options: DENY",
    });
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(fetchSpy.mock.calls[0][0]).toBe(
      "https://aquaveda-v2-one.vercel.app",
    );
    expect(response.headers.get("cache-control")).toContain("s-maxage");
  });

  it("measures the policy against this site's own origin", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        respond({
          "content-security-policy":
            "frame-ancestors https://portfolio.example",
        }),
      ),
    );
    expect(await (await get("?project=halotask")).json()).toEqual({
      embeddable: true,
    });
  });


  it("does not follow redirects to another destination", async () => {
    const redirect = new Response(null, {
      status: 302,
      headers: { location: "http://127.0.0.1:8080/private" },
    });
    const fetchSpy = vi.fn().mockResolvedValue(redirect);
    vi.stubGlobal("fetch", fetchSpy);

    const response = await get("?project=aquaveda-v2");

    expect(await response.json()).toEqual({ embeddable: null });
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://aquaveda-v2-one.vercel.app",
      expect.objectContaining({ redirect: "manual" }),
    );
  });

  it("says it cannot tell when the site does not answer", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));

    expect(await (await get("?project=halotask")).json()).toEqual({
      embeddable: null,
    });
  });
});
