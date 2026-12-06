import type { NextConfig } from "next";
import { assertNoDeploymentAudio } from "./scripts/local-audio.mjs";

assertNoDeploymentAudio();

const nextConfig: NextConfig = {
  agentRules: false,
  productionBrowserSourceMaps: false,
  devIndicators: false,
};

export default nextConfig;
