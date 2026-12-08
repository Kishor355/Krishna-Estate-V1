import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: { root: process.cwd() },

  /**
   * Cache policy.
   *
   * Next.js prerenders these routes as static HTML and, by default, serves
   * them with `s-maxage=31536000` — a one-year shared cache. For a listings
   * product that is actively harmful: plot statuses change weekly, and BR-02
   * requires a status change to be visible immediately. A one-year edge cache
   * means a buyer can be shown "Available" for a plot that sold months ago.
   *
   * So: HTML always revalidates; only content-hashed build assets are cached
   * hard, because their filenames change whenever their contents do.
   */
  async headers() {
    // Order matters: Next applies the last matching rule for a given header
    // key, so the catch-all goes first and the specific overrides follow it.
    return [
      {
        // Everything else — including every page of HTML.
        source: "/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, s-maxage=0, must-revalidate",
          },
        ],
      },
      {
        // Immutable: filenames contain a content hash.
        source: "/_next/static/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default nextConfig;
