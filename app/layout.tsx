import { MeterHistoryProvider } from "@/components/ui/evidence-meter";
import localFont from "next/font/local";
import Link from "next/link";
import { baseMetadata } from "@/lib/metadata";
import { ReducedMotionProvider } from "@/lib/reduced-motion";
import { SoundInteractions } from "@/components/layout/sound-effects";
import { SkipToContent } from "@/components/layout/skip-to-content";
import { sitePages } from "@/lib/site-pages";
import "./globals.css";
import "./editorial.css";

const serif = localFont({
  src: "./fonts/garamond.woff2",
  weight: "400 800",
  variable: "--font-garamond",
});
const machine = localFont({
  src: "./fonts/dg16.woff2",
  variable: "--font-machine",
});
const display = localFont({
  src: "./fonts/doto.woff2",
  weight: "100 900",
  variable: "--font-display",
});
export const metadata = baseMetadata;
export const viewport = { colorScheme: "dark", themeColor: "#0c0a09" };
const navigation = [
  sitePages.archive,
  sitePages.operations,
  sitePages.projects,
  { href: "/about", label: "About" },
  sitePages.contact,
];

function Masthead() {
  return (
    <header className="folio-head">
      <Link className="folio-brand caps" href="/">
        abyzz
      </Link>
      <nav aria-label="Primary">
        {navigation.map(({ href, label }, i) => (
          <Link key={href} href={href}>
            <span className="index-number">0{i + 1}</span>
            {label}
          </Link>
        ))}
      </nav>
      <span className="field-label">Alpha field</span>
    </header>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={[serif.variable, machine.variable, display.variable].join(" ")}
    >
      <body>
        <ReducedMotionProvider>
          <SoundInteractions />
          <SkipToContent />
          <div className="folio">
            <Masthead />
            <MeterHistoryProvider>{children}</MeterHistoryProvider>
            <footer className="folio-footer">
              <span className="caps">El Psy Kongroo</span>
              <span>
                <Link href="/about#credits">Credits</Link> ·{" "}
                <a href="https://github.com/xoabi/abyzz-blog">Source</a>
              </span>
            </footer>
          </div>
        </ReducedMotionProvider>
      </body>
    </html>
  );
}
