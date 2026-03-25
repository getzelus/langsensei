import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Empty config, rely on Turbopack's native node module ignorings
  serverExternalPackages: ['youtube-dl-exec'],
};

export default nextConfig;
