import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16's caching model: nothing is cached unless we mark it with
  // "use cache". We will cache only the product list.
  cacheComponents: true,
  // Links prefetch one shared shell per page, not one request per link.
  partialPrefetching: true,
  // Hide Next.js's "N" button in development: it covered the cart bar and the
  // search box. Build and runtime errors still show.
  devIndicators: false,
  images: {
    // Product photos come from DummyJSON's image server. Next.js resizes each
    // one to the width its card needs and keeps the result.
    remotePatterns: [new URL("https://cdn.dummyjson.com/product-images/**")],
    // AVIF photos are about 60% smaller than WebP here (3.5 KB instead of
    // 8.5 KB). Browsers that can't show AVIF get WebP.
    formats: ["image/avif", "image/webp"],
  },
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
