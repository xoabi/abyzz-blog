import { PageBackdrop } from "@/components/layout/page-backdrop";
import { Providers } from "@/components/layout/providers";
import { SiteShell } from "@/components/layout/site-shell";
import { SkipToContent } from "@/components/layout/skip-to-content";
import { baseMetadata } from "@/lib/metadata";
import { initializeTheme } from "@/lib/theme";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "./globals.css";

const nixie = localFont({
  src: "./fonts/nixie-digits.ttf",
  variable: "--font-nixie",
  display: "swap",
  preload: false,
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = baseMetadata;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>): ReactNode {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="Canvas" />
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${nixie.variable} bg-background text-foreground min-h-screen font-sans antialiased`}
      >
        <Providers>
          <SkipToContent />
          <PageBackdrop />
          <SiteShell>{children}</SiteShell>
        </Providers>
      </body>
    </html>
  );
}
