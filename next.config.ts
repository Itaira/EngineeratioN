import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Single-user, fully dynamic, cookie-gated app: nothing is worth prerendering or caching.
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
