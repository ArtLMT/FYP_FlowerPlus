import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // The admin assistant answers after up to a few model and tool calls; the rewrite's default 30 s is too short.
    proxyTimeout: 90_000,
  },
  async rewrites() {
    const backend = process.env.FLOWERPLUS_API_ORIGIN ?? "http://localhost:8080";
    return [
      { source: "/api/:path*", destination: `${backend}/api/:path*` },
      { source: "/media/:path*", destination: `${backend}/media/:path*` },
    ];
  },
  images: {
    remotePatterns: [
      {
        // Current placeholder images from Lovable/AIDA
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      // When your backend is ready, add its hostname here, e.g.:
      // {
      //   protocol: "https",
      //   hostname: "api.flowerplus.com",
      //   pathname: "/images/**",
      // },
    ],
  },
};

export default nextConfig;
