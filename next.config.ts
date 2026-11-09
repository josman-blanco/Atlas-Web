import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/app/admin", destination: "/admin", permanent: false },
      { source: "/app/admin/:path*", destination: "/admin", permanent: false },
    ];
  },
};

export default nextConfig;
