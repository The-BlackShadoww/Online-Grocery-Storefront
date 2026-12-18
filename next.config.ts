import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16's caching model: nothing is cached unless we mark it with
  // "use cache". We will cache only the product list.
  cacheComponents: true,
  // Links prefetch one shared shell per page, not one request per link.
  partialPrefetching: true,
  // Tailwind CSS 4 runs as a Turbopack loader on our CSS files.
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
