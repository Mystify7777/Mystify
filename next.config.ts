import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_INSIGHTS_ENABLED: String(
      process.env.INSIGHTS_ENABLED === "true" && Boolean(process.env.INSIGHTS_DATABASE_URL),
    ),
  },
  transpilePackages: ["@mystify/insights"],
  experimental: {
    // Dev-only benefit: framer-motion's barrel is the largest single source
    // of modules on the root route. See docs/engineering/dev-startup.md.
    optimizePackageImports: ["framer-motion"],
  },
};

export default nextConfig;
