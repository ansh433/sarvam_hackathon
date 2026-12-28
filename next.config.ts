import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Reads its own binary from disk, so it can't be bundled.
  serverExternalPackages: ["@resvg/resvg-js", "fontkit", "pg"],
};

export default nextConfig;
