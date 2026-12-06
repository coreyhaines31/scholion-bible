import type { NextConfig } from "next";
const indexingEnabled =
  process.env.VERCEL_ENV === "production" &&
  process.env.SCHOLION_INDEXING === "enabled";
const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      ...(!indexingEnabled
        ? [
            {
              source: "/:path*",
              headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
            },
          ]
        : []),
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/data/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/:path(library|settings|search|offline|today|brand-review)",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/plans/:path(new|import)",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
};
export default config;
