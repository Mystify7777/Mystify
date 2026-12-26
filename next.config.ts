import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_HAS_PORTRAIT: String(existsSync("public/images/profile.webp")),
    NEXT_PUBLIC_SUMMARY_ENABLED: String(
      process.env.INSIGHTS_ENABLED === "true" &&
        Boolean(process.env.INSIGHTS_SUMMARY_URL),
    ),
    NEXT_PUBLIC_INSIGHTS_ENABLED: String(
      process.env.INSIGHTS_ENABLED === "true" &&
        Boolean(process.env.INSIGHTS_DATABASE_URL),
    ),
  },
  transpilePackages: ["@mystify/insights"],
  async headers() {
    return [
      {
        source: "/owner/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
    ];
  },
  experimental: {
    // Dev-only benefit: framer-motion's barrel is the largest single source
    // of modules on the root route. See docs/engineering/dev-startup.md.
    optimizePackageImports: ["framer-motion"],
  },
};

export default nextConfig;
