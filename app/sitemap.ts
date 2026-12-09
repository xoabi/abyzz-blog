import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/metadata";
import { getAllArchiveEntries } from "@/lib/archive";
import { getAllOperations } from "@/lib/operations";
import { getGadgets } from "@/lib/gadgets";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url;
  const [entries, operations, gadgets] = await Promise.all([
    getAllArchiveEntries(),
    getAllOperations(),
    getGadgets(),
  ]);

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...[
      "/about",
      "/projects",
      "/members",
      "/profile",
      "/archive",
      "/operations",
    ].map((route) => ({
      url: `${baseUrl}${route}`,
    })),
    ...entries
      .filter((entry) => !entry.draft)
      .map((entry) => ({
        url: `${baseUrl}/archive/${encodeURIComponent(entry.slug)}`,
        lastModified: new Date(entry.date),
      })),
    ...operations
      .filter((operation) => !operation.draft)
      .map((operation) => ({
        url: `${baseUrl}/operations/${encodeURIComponent(operation.slug)}`,
        lastModified: new Date(operation.date),
      })),
    ...gadgets
      .filter(({ frontmatter }) => !frontmatter.draft)
      .map(({ slug, frontmatter }) => ({
        url: `${baseUrl}/projects/${slug}`,
        lastModified: new Date(frontmatter.finished ?? frontmatter.started),
      })),
  ];
}
