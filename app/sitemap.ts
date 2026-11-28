import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/metadata";
import { getAllArchiveEntries } from "@/lib/archive";
import { attractorFieldHref, getAttractorFields } from "@/lib/attractor-fields";
import { getAllOperations } from "@/lib/operations";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url;
  const [entries, operations] = await Promise.all([
    getAllArchiveEntries(),
    getAllOperations(),
  ]);
  const tags = new Set(
    [...entries, ...operations]
      .filter((entry) => !entry.draft)
      .flatMap((entry) =>
        getAttractorFields(entry.tags).map(({ slug }) => slug)
      )
  );

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...["/about", "/projects", "/license", "/archive", "/operations"].map(
      (route) => ({
        url: `${baseUrl}${route}`,
      })
    ),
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
    ...Array.from(tags, (tag) => ({
      url: `${baseUrl}${attractorFieldHref(tag)}`,
    })),
  ];
}
