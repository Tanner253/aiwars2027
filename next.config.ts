import type { NextConfig } from "next";

// Pages are static. Market data, stats and arcade scores run on demand.
const nextConfig: NextConfig = {
  trailingSlash: true,
  devIndicators: false,
  images: { unoptimized: true },
};

export default nextConfig;
