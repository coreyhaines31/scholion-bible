import type { NextConfig } from "next";
const indexingEnabled =
  process.env.VERCEL_ENV === "production" &&
  process.env.SCHOLION_INDEXING === "enabled";
const analyticsHost =
  process.env.VERCEL_ENV === "production" &&
  /^[A-Z0-9]{7,16}$/i.test(process.env.NEXT_PUBLIC_FATHOM_SITE_ID ?? "")
    ? " https://cdn.usefathom.com"
    : "";
const managedHosts =
  process.env.VERCEL_ENV === "production" &&
  /^tk_[A-Za-z0-9_-]{8,}$/.test(process.env.NEXT_PUBLIC_TRACERKIT_KEY ?? "") &&
  /^hs_[a-f0-9]{24}$/.test(process.env.NEXT_PUBLIC_HEADSTREAM_KEY ?? "") &&
  /^[A-Z0-9]{7,16}$/i.test(process.env.NEXT_PUBLIC_FATHOM_SITE_ID ?? "")
    ? " https://tracerkit.com https://in.headstream.app"
    : "";
const dev = process.env.NODE_ENV === "development";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}${analyticsHost}${managedHosts}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${analyticsHost}`,
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws: wss:" : ""}${analyticsHost}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");
const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingIncludes: { "/*": ["./server-data/**/*"] },
  outputFileTracingExcludes: {
    "/api/analytics/**": ["./server-data/**/*"],
    "/*": ["../../data/packs/**/*", "public/data/**/*"],
  },
  async rewrites() {
    return [
      {
        source: "/brand/colophon-1/:asset",
        destination: "/brand/:asset",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      ...(!indexingEnabled
        ? [
            {
              source: "/:path*",
              headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
            },
          ]
        : []),
      {
        source: "/:path*",
        missing: [{ type: "host", value: "scholionbible\\.com" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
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
        source:
          "/:path(library|settings|search|offline|today|brand-review|review)",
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
