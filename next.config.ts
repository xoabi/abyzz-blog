import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { resolveSiteOrigin } from "./lib/site-origin";

const nextConfig: NextConfig = {
  agentRules: false,
  productionBrowserSourceMaps: false,
  devIndicators: false,
  async redirects() {
    return [{ source: "/license", destination: "/profile", permanent: true }];
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD)
    resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, true);
  return nextConfig;
}
