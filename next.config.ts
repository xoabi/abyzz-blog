import type { NextConfig } from "next";
import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
} from "next/constants";
import { resolveSiteOrigin } from "./lib/site-origin";
import { assertProductionDraftIsolation } from "./scripts/draft-guard.mjs";

const nextConfig: NextConfig = {
  agentRules: false,
  productionBrowserSourceMaps: false,
  devIndicators: false,
  outputFileTracingExcludes: {
    "/*": ["./content/_drafts/**", "./public/_drafts/**"],
  },
  async redirects() {
    return [
      { source: "/license", destination: "/profile", permanent: true },
      {
        source: "/archive/:path*",
        destination: "/notes/:path*",
        permanent: true,
      },
      {
        source: "/operations/:path*",
        destination: "/experiments/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      ...["q", "event", "ctf", "field", "tag", "difficulty"].map((key) => ({
        source: "/experiments",
        has: [{ type: "query" as const, key }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      })),
      ...["q", "tag", "kind"].map((key) => ({
        source: "/notes",
        has: [{ type: "query" as const, key }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      })),
    ];
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, true);
    assertProductionDraftIsolation();
  }
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      ...nextConfig,
      ...(process.env.ABYZZ_DRAFT_FIXTURE === "1"
        ? {
            distDir: ".next/draft-fixture",
            typescript: { tsconfigPath: "tsconfig.abyzz-draft-fixture.json" },
          }
        : {}),
      async rewrites() {
        return [
          {
            source: "/_drafts/:slug/:file",
            destination: "/draft-media/:slug/:file",
          },
        ];
      },
    };
  }
  return nextConfig;
}
