import type { Metadata } from "next";
import { resolveSiteOrigin } from "./site-origin.ts";
import { scrubFlags } from "./flags.ts";

const siteUrl = resolveSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL);

export const siteConfig = {
  name: ".abyzz",
  description:
    "Personal cybersecurity archive focused on DFIR, CTFs, security research, projects, and technical notes.",
  url: siteUrl,
  ogImage: "/og-image.png",
  creator: ".abyzz",
  authors: [
    {
      name: "Abijith Anna",
      url: siteUrl,
    },
  ],
  keywords: [
    "cybersecurity",
    "digital forensics",
    "DFIR",
    "CTF",
    "security research",
    "OSINT",
    "portfolio",
    "technical blog",
  ],
} as const;

export const baseMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  authors: [...siteConfig.authors],
  creator: siteConfig.creator,
  publisher: siteConfig.name,
  robots: {
    googleBot: {
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: siteConfig.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
    creator: siteConfig.creator,
  },
  manifest: "/site.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export function createMetadata({
  title,
  description,
  path = "/",
  image,
  noIndex = false,
}: {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const url = `${siteConfig.url}${path}`;
  const ogImage = image ?? siteConfig.ogImage;
  title = title && scrubFlags(title);
  const summary = scrubFlags(description?.trim() || siteConfig.description);

  return {
    title,
    description: summary,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: title ?? siteConfig.name,
      description: summary,
      url,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: title ?? siteConfig.name,
        },
      ],
    },
    twitter: {
      title: title ?? siteConfig.name,
      description: summary,
      images: [ogImage],
    },
    ...(noIndex && {
      robots: {
        index: false,
        follow: false,
      },
    }),
  };
}
