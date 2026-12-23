import type { NextConfig } from "next";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const config: NextConfig = {
  output: "standalone",
  trailingSlash: true,
  poweredByHeader: false,
  turbopack: { root: __dirname, rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  images: {
    // AVIF is smaller but takes far more work to make than a small server can spare.
    formats: ["image/webp"],
    qualities: [70, 75],
    minimumCacheTTL: 2678400,
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      ...(supabase
        ? [
            {
              protocol: supabase.protocol.replace(":", "") as "http" | "https",
              hostname: supabase.hostname,
              port: supabase.port,
              pathname: "/storage/v1/object/public/**",
            },
          ]
        : []),
    ],
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production" || supabase?.hostname === "127.0.0.1",
  },
  experimental: { staticGenerationRetryCount: 3, serverActions: { bodySizeLimit: "6mb" } },
  async redirects() {
    return ["/pricing", "/advertise"].map((source) => ({
      source: `${source}/`,
      destination: "/advertise-with-us/",
      permanent: true,
    }));
  },
  async headers() {
    // Browsers ask for the newest page each time. The server always has a finished copy and renews it in the background.
    const page =
      "/((?!(?:admin|dashboard|api|auth|login|register|forgot-password|reset-password|_next)(?:/|$)|.*\\.).*)";
    const files = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    return [
      { source: page, headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] },
      { source: "/:dir(brand|images|map-icons)/:file*", headers: files },
      { source: "/icons.svg", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};
export default config;
