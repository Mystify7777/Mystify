import { describe, expect, it } from "vitest";
import {
  evaluateEmbedding,
  type FramingHeaders,
} from "@/features/live/embedding";

const PARENT = "https://portfolio.example";
const SITE = "https://app.vercel.app/";

const verdict = (headers: Partial<FramingHeaders>) =>
  evaluateEmbedding(
    { xFrameOptions: null, contentSecurityPolicy: null, ...headers },
    PARENT,
    SITE,
  );

describe("evaluateEmbedding", () => {
  it("allows a site that sends no framing rule", () => {
    expect(verdict({})).toEqual({ embeddable: true });
    expect(
      verdict({ contentSecurityPolicy: "default-src 'self'; img-src *" }),
    ).toEqual({ embeddable: true });
  });

  it.each([
    ["DENY", "X-Frame-Options: DENY"],
    ["deny", "X-Frame-Options: DENY"],
    ["SAMEORIGIN", "X-Frame-Options: SAMEORIGIN"],
  ])("refuses X-Frame-Options %s from another origin", (value, reason) => {
    expect(verdict({ xFrameOptions: value })).toEqual({
      embeddable: false,
      reason,
    });
  });

  it("lets a site frame itself under SAMEORIGIN", () => {
    expect(
      evaluateEmbedding(
        { xFrameOptions: "SAMEORIGIN", contentSecurityPolicy: null },
        "https://app.vercel.app",
        SITE,
      ),
    ).toEqual({ embeddable: true });
  });

  it("cannot tell with the obsolete ALLOW-FROM", () => {
    expect(
      verdict({ xFrameOptions: "ALLOW-FROM https://portfolio.example" }),
    ).toEqual({ embeddable: null });
  });

  it("refuses frame-ancestors 'none' and 'self'", () => {
    expect(
      verdict({ contentSecurityPolicy: "frame-ancestors 'none'" }),
    ).toEqual({
      embeddable: false,
      reason: "Content-Security-Policy: frame-ancestors 'none'",
    });
    expect(
      verdict({ contentSecurityPolicy: "frame-ancestors 'self'" }),
    ).toMatchObject({ embeddable: false });
  });

  it("allows an ancestor that is named, wildcarded or a bare scheme", () => {
    for (const policy of [
      "frame-ancestors https://portfolio.example",
      "frame-ancestors portfolio.example",
      "frame-ancestors 'self' https://portfolio.example",
      "frame-ancestors https://*.example",
      "frame-ancestors https:",
      "frame-ancestors *",
      "frame-ancestors https://portfolio.example:443",
    ]) {
      expect(verdict({ contentSecurityPolicy: policy }), policy).toEqual({
        embeddable: true,
      });
    }
  });

  it("refuses an ancestor list that leaves this site out", () => {
    for (const policy of [
      "frame-ancestors https://other.example",
      "frame-ancestors http://portfolio.example",
      "frame-ancestors https://portfolio.example:8443",
      "frame-ancestors https://*.other.example",
    ]) {
      expect(verdict({ contentSecurityPolicy: policy }), policy).toMatchObject({
        embeddable: false,
      });
    }
  });

  it("lets frame-ancestors override X-Frame-Options, as browsers do", () => {
    expect(
      verdict({
        xFrameOptions: "DENY",
        contentSecurityPolicy: "frame-ancestors https://portfolio.example",
      }),
    ).toEqual({ embeddable: true });
  });

  it("requires every policy the site sent to allow it", () => {
    expect(
      verdict({
        contentSecurityPolicy: "frame-ancestors *, frame-ancestors 'none'",
      }),
    ).toMatchObject({ embeddable: false });
  });

  it("says it cannot tell rather than guess at a source it cannot read", () => {
    expect(
      verdict({ contentSecurityPolicy: "frame-ancestors 'nonce-abc'" }),
    ).toEqual({ embeddable: null });
  });
});
