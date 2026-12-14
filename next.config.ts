import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Dev-only benefit: framer-motion's barrel is the largest single source
    // of modules on the root route. See docs/engineering/dev-startup.md.
    optimizePackageImports: ["framer-motion"],
  },
};

export default nextConfig;
