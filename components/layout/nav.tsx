"use client";

import { useTheme } from "@/components/layout/theme-provider";
import { SoundToggle } from "@/components/layout/sound-effects";
import { DivergenceMeter } from "@/components/ui/divergence-meter";
import { sfx } from "@/lib/sfx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const NAV_ITEMS = [
  { label: "Lab Notes", href: "/archive" },
  { label: "Experiments", href: "/operations" },
  { label: "Gadgets", href: "/projects" },
  { label: "About", href: "/about" },
] as const;

const themeChoices = {
  system: { next: "dark", title: "System" },
  dark: { next: "light", title: "Dark (Alpha)" },
  light: { next: "system", title: "Light (Beta)" },
} as const;

function NavThemeToggle(): ReactNode {
  const { theme, setTheme } = useTheme();
  const { next, title } = themeChoices[theme];
  const label =
    "Theme: " + title + ". Switch to " + themeChoices[next].title + ".";

  return (
    <button
      type="button"
      data-sfx="custom"
      data-mode={theme}
      onClick={() => {
        setTheme(next);
        sfx.play("warble");
      }}
      aria-label={label}
      title={label}
      className="button cursor-target header-theme"
    >
      {theme}
      <span className="header-theme-meter" aria-hidden="true" />
    </button>
  );
}

export function Nav({
  value,
  unknown,
  onMeterClick,
  bootDuration,
}: {
  value: string;
  unknown: boolean;
  onMeterClick: () => void;
  bootDuration: number;
}): ReactNode {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0);
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className="site-header" data-scrolled={scrolled}>
      <div className="header-inner">
        <div className="header-brand">
          <Link
            href="/"
            className="cursor-target wordmark"
            aria-label="abyzz home"
            data-label="abyzz"
          >
            abyzz
          </Link>
          <DivergenceMeter
            value={value}
            from={bootDuration ? "0.000000" : undefined}
            duration={bootDuration || undefined}
            interactive
            unknown={unknown}
            onClick={onMeterClick}
            sound
          />
        </div>
        <nav className="header-nav" aria-label="Primary">
          <ul>
            {NAV_ITEMS.map(({ href, label }) => {
              const active =
                pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className="cursor-target"
                    aria-current={active ? "page" : undefined}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href="/about#d-mail" className="cursor-target">
                D-Mail
              </Link>
            </li>
          </ul>
        </nav>
        <div className="header-actions">
          <SoundToggle />
          <NavThemeToggle />
        </div>
      </div>
    </header>
  );
}
