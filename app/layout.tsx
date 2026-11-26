import { Footer } from "@/components/layout/footer";
import { ScrollProgress } from "@/components/layout/scroll-progress";
import { WorldlineSpine } from "@/components/layout/worldline-spine";
import { Nav } from "@/components/layout/nav";
import { PageBackdrop } from "@/components/layout/page-backdrop";
import { Providers } from "@/components/layout/providers";
import { SkipToContent } from "@/components/layout/skip-to-content";
import { baseMetadata } from "@/lib/metadata";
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

// Runs before the body is parsed, independently of React hydration.
const initializeTheme = `(() => {
  let mode;
  try { mode = localStorage.getItem("abyzz:theme") ?? localStorage.getItem("abyzz-theme"); } catch {}
  const theme = mode === "light" || mode === "dark" ? mode :
    matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const color = getComputedStyle(root).getPropertyValue("--bg").trim();
  if (color) document.querySelector('meta[name="theme-color"]').content = color;
})();`;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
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
          <Nav />
          <WorldlineSpine />
          <ScrollProgress mobileOnly />
          <div id="page-content">{children}</div>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
