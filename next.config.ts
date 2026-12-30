import type { NextConfig } from "next";

const PUBLIC_API = "/api/:path(season|widget|almanac|cities|calendar|microseasons)";
const PUBLIC_API_V1 = "/api/v1/:path(season|widget|almanac|cities|calendar)";
const corsHeaders = [{ key: "Access-Control-Allow-Origin", value: "*" }];

const nextConfig: NextConfig = {
  serverExternalPackages: ["@tiny-seasons/core"],
  // Read from disk at runtime, so the bundler can't discover them.
  outputFileTracingIncludes: { "/**": ["./data/**"] },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.are.na" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  async headers() {
    return [
      { source: PUBLIC_API, headers: corsHeaders },
      { source: PUBLIC_API_V1, headers: corsHeaders },
    ];
  },
  async rewrites() {
    return [
      { source: PUBLIC_API_V1, destination: "/api/:path" },
      // The original site published its feed at this spelling.
      { source: "/api/calender", destination: "/api/calendar" },
    ];
  },
};

export default nextConfig;
