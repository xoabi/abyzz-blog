import { MeterHistoryProvider } from "@/components/ui/evidence-meter";
import localFont from "next/font/local";
import Link from "next/link";
import { LAUNCH_DATE } from "@/lib/config";
import { baseMetadata, siteConfig } from "@/lib/metadata";
import {
  AttractorFieldLabel,
  ReadingPreferences,
} from "@/components/layout/reading-preferences";
import { ReadingSettingsPanel } from "@/components/layout/reading-settings-panel";
import { BadgeArtwork } from "@/components/layout/badge-artwork";
import { SoundInteractions } from "@/components/layout/sound-effects";
import { SkipToContent } from "@/components/layout/skip-to-content";
import { FolioNavigation } from "@/components/layout/folio-navigation";
import { WorldlineContent } from "@/components/layout/worldline-motion";
import { ScrollRuler } from "@/components/layout/scroll-ruler";
import { WorldlineTrace } from "@/components/layout/worldline-trace";
import { LabPlayerGate } from "@/components/layout/lab-player-gate";
import { FolioMotion } from "@/components/layout/folio-motion";
import { FooterCredits } from "@/components/layout/footer-credits";
import { musicTracks } from "@/lib/music";
import "./globals.css";
import "./editorial.css";
import "./instruments.css";
import "@/components/layout/scroll-effects.css";
import "@/components/layout/folio-motion.css";

const serif = localFont({
  src: "./fonts/garamond.woff2",
  weight: "400 800",
  variable: "--font-garamond",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
const pixel = localFont({
  src: "./fonts/vt323-latin.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  variable: "--font-pixel",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});
const japanese = localFont({
  src: "./fonts/dotgothic16-ja.woff2",
  variable: "--font-japanese",
  weight: "400",
  display: "swap",
  adjustFontFallback: false,
  preload: false,
});
const display = localFont({
  src: "./fonts/doto.woff2",
  weight: "100 900",
  variable: "--font-display",
  preload: false,
});
export const metadata = baseMetadata;
export const viewport = { colorScheme: "dark", themeColor: "#0c0a09" };
const playerDemo =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_PLAYER_DEMO === "1";
function SignalRule() {
  return (
    <div className="signal-rule" aria-hidden="true">
      <svg
        width="114"
        height="14"
        viewBox="-57 -7 114 14"
        fill="none"
        stroke="currentColor"
      >
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M57 0H36L31 -4H18L12 0H6M36 0L31 4H18L12 0" />
            <path d="M47 -2V2M51 -2V2" />
            <path stroke="var(--nixie)" strokeWidth="2" d="M29 0H20" />
          </g>
        ))}
        <path stroke="var(--nixie)" d="M0 -5 5 0 0 5 -5 0Z" />
        <circle r="1.5" fill="var(--nixie)" stroke="none" />
      </svg>
    </div>
  );
}

function Masthead() {
  return (
    <header className="folio-head">
      <Link className="folio-brand" href="/" scroll={false}>
        <svg
          width="29"
          height="29"
          viewBox="0 0 32 32"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M2 10V2h8m12 0h8v8M2 22v8h8m12 0h8v-8" />
          <g className="iris">
            <circle cx="16" cy="16" r="11" strokeDasharray="14 3.28" />
            <path d="M7 21 16 9l9 12M12 15h8" />
          </g>
        </svg>
        abyzz
      </Link>
      <FolioNavigation />
      <div className="masthead-field">
        <AttractorFieldLabel />
        <ReadingSettingsPanel artwork={<BadgeArtwork />} />
      </div>
      <SignalRule />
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
      suppressHydrationWarning
      className={[
        serif.variable,
        pixel.variable,
        japanese.variable,
        display.variable,
      ].join(" ")}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(()=>{function update(){const ratio=window.devicePixelRatio||1;document.documentElement.style.setProperty('--device-pixel',1/ratio+'px');matchMedia('(resolution: '+ratio+'dppx)').addEventListener('change',update,{once:true})}update()})()",
          }}
        />
      </head>
      <body>
        <ReadingPreferences>
          <FolioMotion />
          <SoundInteractions />
          <SkipToContent />
          <div className="folio-wallpaper" aria-hidden="true">
            <span className="wallpaper-center" />
            <span className="wallpaper-edge" />
          </div>
          <div className="folio">
            <WorldlineTrace />
            <div className="masthead-slot">
              <Masthead />
            </div>
            <MeterHistoryProvider>
              <WorldlineContent>{children}</WorldlineContent>
            </MeterHistoryProvider>
            <footer className="folio-footer">
              <SignalRule />
              <div className="folio-footer-signature">
                <span className="caps">El Psy Kongroo</span>
                <small className="folio-copyright">
                  © {LAUNCH_DATE.slice(0, 4)} {siteConfig.authors[0].name}
                </small>
              </div>
              <div className="folio-footer-actions">
                <Link href="/profile" prefetch={false} scroll={false}>
                  Profile
                </Link>{" "}
                ·{" "}
                <Link href="/members" prefetch={false} scroll={false}>
                  Lab Members
                </Link>{" "}
                · <FooterCredits /> ·{" "}
                <a href="https://github.com/xoabi/abyzz-blog">Source</a>
              </div>
            </footer>
          </div>
          <ScrollRuler />
          {(musicTracks.length > 0 || playerDemo) && (
            <LabPlayerGate tracks={musicTracks} demo={playerDemo} />
          )}
        </ReadingPreferences>
      </body>
    </html>
  );
}
