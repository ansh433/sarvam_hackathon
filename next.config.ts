import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Reads its own binary from disk, so it can't be bundled.
  serverExternalPackages: ["@resvg/resvg-js", "fontkit", "pg", "@electric-sql/pglite", "@electric-sql/pglite-socket"],
  // Read from disk by name while running, so Vercel can't tell by itself that they're needed.
  outputFileTracingIncludes: {
    "/**": [
      "./challenges/**",
      "./src/shared/schema.sql",
      "./node_modules/@electric-sql/pglite/dist/**",
      "./node_modules/@expo-google-fonts/{baloo-2,modak}/**/*.ttf",
    ],
  },
};

export default nextConfig;
