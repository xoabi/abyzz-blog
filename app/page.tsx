import { Hero } from "@/components/hero/hero";
import { createMetadata } from "@/lib/metadata";
import { sitePages } from "@/lib/site-pages";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: sitePages.home.label,
  description:
    "Personal cybersecurity archive of .abyzz — DFIR, CTFs, projects, research, and notes.",
  path: sitePages.home.href,
});

export default function HomePage(): ReactNode {
  return (
    <main id="main-content" tabIndex={-1} className="page-shell home-page">
      <Hero />
    </main>
  );
}
