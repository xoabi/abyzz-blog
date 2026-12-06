import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  productionBrowserSourceMaps: false,
  ...(process.env.NEXT_PUBLIC_PLAYER_DEMO === "1" && {
    devIndicators: false as const,
  }),
};

export default nextConfig;
