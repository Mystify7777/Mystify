import { it, expect } from "vitest";
import { publicOrigin, homeMetadata } from "./site";
it("keeps local and preview pages out of the index", () => {
  for (const env of [
    {},
    { VERCEL_ENV: "preview", SITE_URL: "https://example.org" },
  ]) {
    const meta = homeMetadata(publicOrigin(env));
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.alternates).toBeUndefined();
  }
});
it("uses a stable production URL for canonical and sharing", () => {
  const env = {
    VERCEL_ENV: "production",
    VERCEL_PROJECT_PRODUCTION_URL: "portfolio.vercel.app",
  };
  expect(publicOrigin(env)?.href).toBe("https://portfolio.vercel.app/");
  const origin = publicOrigin({ ...env, SITE_URL: "https://example.org" });
  const meta = homeMetadata(origin);
  expect(meta.alternates?.canonical?.toString()).toBe("https://example.org/");
  expect(meta.openGraph?.images).toEqual([
    expect.objectContaining({ url: new URL("https://example.org/share") }),
  ]);
  expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
  expect(() => publicOrigin({ SITE_URL: "http://localhost:3000" })).toThrow();
});
