import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/metadata";
import { getAllNotes } from "@/lib/notes";
import { getAllExperiments } from "@/lib/experiments";
import { getGadgets } from "@/lib/gadgets";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url;
  const [entries, operations, gadgets] = await Promise.all([
    getAllNotes(),
    getAllExperiments(),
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
      "/notes",
      "/experiments",
    ].map((route) => ({
      url: `${baseUrl}${route}`,
    })),
    ...entries
      .filter((entry) => !entry.draft)
      .map((entry) => ({
        url: `${baseUrl}/notes/${encodeURIComponent(entry.slug)}`,
        lastModified: new Date(entry.date),
      })),
    ...operations
      .filter((operation) => !operation.draft)
      .map((operation) => ({
        url: `${baseUrl}/experiments/${encodeURIComponent(operation.slug)}`,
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
