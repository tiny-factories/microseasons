import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@tiny-seasons/core"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.are.na" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
};

export default nextConfig;
