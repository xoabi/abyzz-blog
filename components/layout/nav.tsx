"use client";

import { Moon, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "@/components/layout/theme-provider";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

type NavItem = {
  label: string;
  href: string;
};

const NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Operations", href: "/operations" },
  { label: "Archive", href: "/archive" },
  { label: "Projects", href: "/projects" },
  { label: "Profile", href: "/license" },
];

function useIsMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}


function NavThemeToggle(): ReactNode {
  const mounted = useIsMounted();
  const { setTheme, resolvedTheme } = useTheme();
  const isDark = mounted && resolvedTheme === "dark";

  const toggleTheme = (event: React.MouseEvent<HTMLButtonElement>): void => {
    const next = isDark ? "light" : "dark";

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const supportsViewTransitions =
      typeof document !== "undefined" &&
      typeof document.startViewTransition === "function";

    if (!supportsViewTransitions || prefersReducedMotion) {
      setTheme(next);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const radius =
      Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy)
      ) *
        1.08 +
      24;

    const root = document.documentElement;

    root.style.setProperty("--theme-cx", `${cx}px`);
    root.style.setProperty("--theme-cy", `${cy}px`);
    root.style.setProperty("--theme-r", `${radius}px`);
    root.dataset.themeAnim = "1";

    const transition = document.startViewTransition(() => {
      setTheme(next);
    });

    transition.finished.finally(() => {
      delete root.dataset.themeAnim;
    });
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        mounted
          ? isDark
            ? "Switch to light theme"
            : "Switch to dark theme"
          : "Toggle theme"
      }

      className="cursor-target focus-ring border-foreground/8 bg-background/60 hover:bg-foreground/5 relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-colors"
    >
      <span aria-hidden="true" className="relative h-4 w-4">
        <Sun
          className={`text-foreground absolute inset-0 h-4 w-4 transition-all duration-300 ${
            mounted && isDark
              ? "scale-100 rotate-0 opacity-100"
              : "scale-0 -rotate-90 opacity-0"
          }`}
        />

        <Moon
          className={`text-foreground absolute inset-0 h-4 w-4 transition-all duration-300 ${
            mounted && !isDark
              ? "scale-100 rotate-0 opacity-100"
              : "scale-0 rotate-90 opacity-0"
          }`}
        />
      </span>
    </button>
  );
}

export function Nav(): ReactNode {
  const pathname = usePathname();

  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);

  const [pillRect, setPillRect] = useState<{
    x: number;
    width: number;
  } | null>(null);

  const [hasMeasured, setHasMeasured] = useState(false);

  const activeIndex = NAV_ITEMS.findIndex((item) =>
    item.href === "/"
      ? pathname === "/"
      : pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  const routeAccent = "var(--foreground)";

  useLayoutEffect(() => {
    const list = listRef.current;

    const activeEl = activeIndex >= 0 ? itemRefs.current[activeIndex] : null;

    if (!list || !activeEl) {
      return;
    }

    const measure = () => {
      const listRect = list.getBoundingClientRect();
      const itemRect = activeEl.getBoundingClientRect();
      setPillRect({
        x: itemRect.left - listRect.left,
        width: itemRect.width,
      });
    };
    const frameId = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    observer.observe(activeEl);
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [activeIndex, pathname]);

  useEffect(() => {
    if (!pillRect) return;

    const id = requestAnimationFrame(() => setHasMeasured(true));

    return () => cancelAnimationFrame(id);
  }, [pillRect]);

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 top-0 z-50 px-5 pt-5 sm:px-8"
    >
      <div className="mx-auto flex w-full max-w-275 items-center justify-between">
        <Link
          href="/"

          className="cursor-target group flex items-center gap-2 font-mono text-sm tracking-[-0.02em]"
        >
          <span
            className="h-1.5 w-1.5 rounded-full transition-colors duration-500"
            style={{ backgroundColor: routeAccent }}
          />

          <span className="text-foreground group-hover:text-foreground/70 transition-colors">
            .abyzz
          </span>
        </Link>

        <div className="border-foreground/8 bg-background/70 flex items-center gap-1 rounded-full border p-1.5 shadow-sm backdrop-blur-xl">
          <ul
            ref={listRef}
            className="relative hidden items-center gap-1 md:flex"
          >
            {activeIndex >= 0 && pillRect && (
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{
                  x: pillRect.x,
                  width: pillRect.width,
                }}
                transition={
                  hasMeasured
                    ? {
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }
                    : { duration: 0 }
                }
                style={{
                  left: 0,
                  top: 0,
                  bottom: 0,
                }}
                className="bg-foreground/5 ring-foreground/8 absolute rounded-full ring-1"
              />
            )}

            {NAV_ITEMS.map((item, index) => {
              const isActive = index === activeIndex;

              return (
                <li
                  key={item.href}
                  ref={(element) => {
                    itemRefs.current[index] = element;
                  }}
                  className="relative"
                >
                  <Link
                    href={item.href}

                    aria-current={isActive ? "page" : undefined}
                    className="cursor-target focus-ring relative inline-flex items-center justify-center rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors"
                  >
                    <span
                      className={
                        isActive
                          ? "text-foreground relative z-10"
                          : "text-foreground/50 hover:text-foreground/80 relative z-10"
                      }
                    >
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <NavThemeToggle />
        </div>
      </div>
      <ul className="border-foreground/8 bg-background/95 mx-auto mt-3 flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-2xl border p-1.5 md:hidden">
        {NAV_ITEMS.map((item, index) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={index === activeIndex ? "page" : undefined}
              className={`focus-ring inline-flex min-h-10 items-center rounded-full px-2.5 text-xs font-medium ${index === activeIndex ? "bg-foreground/5 text-foreground" : "text-foreground/60"}`}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
