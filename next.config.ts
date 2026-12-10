import type { NextConfig } from "next";
import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
} from "next/constants";
import { resolveSiteOrigin } from "./lib/site-origin";
import { catalogueFilterKeys } from "./lib/catalogue-query";
import { assertProductionDraftIsolation } from "./scripts/draft-guard.mjs";

const nextConfig: NextConfig = {
  agentRules: false,
  productionBrowserSourceMaps: false,
  devIndicators: false,
  outputFileTracingExcludes: {
    "/*": ["./content/_drafts/**", "./public/_drafts/**"],
  },
};

const serverRouting: Pick<NextConfig, "redirects" | "headers"> = {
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
    return Object.entries(catalogueFilterKeys).flatMap(([source, keys]) =>
      keys.map((key) => ({
        source,
        has: [{ type: "query" as const, key }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      }))
    );
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, true);
    assertProductionDraftIsolation();
    if (process.env.CF_PAGES === "1") {
      return {
        ...nextConfig,
        output: "export",
        env: { NEXT_PUBLIC_PAGES_EXPORT: "1" },
      };
    }
  }
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      ...nextConfig,
      ...serverRouting,
      pageExtensions: ["tsx", "ts", "jsx", "js", "dev.ts"],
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
  return { ...nextConfig, ...serverRouting };
}
