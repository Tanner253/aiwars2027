import type { NextConfig } from "next";

// Pages are static. Only the read-only market and stats endpoints run on demand.
const nextConfig: NextConfig = {
  trailingSlash: true,
  devIndicators: false,
  images: { unoptimized: true },
};

export default nextConfig;
