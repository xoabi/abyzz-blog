"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { sitePages } from "@/lib/site-pages";

const links = [
  sitePages.notes,
  sitePages.experiments,
  sitePages.projects,
  { href: "/about", label: "About me" },
  sitePages.members,
  sitePages.contact,
];
const routeEvent = "abyzz:route-committed";

function subscribe(callback: () => void) {
  const observer = new MutationObserver((records) => {
    if (
      records.some(({ addedNodes, removedNodes }) =>
        [...addedNodes, ...removedNodes].some(
          (node) =>
            node instanceof Element &&
            (node.matches("[data-not-found]") ||
              node.querySelector("[data-not-found]"))
        )
      )
    )
      callback();
  });
  const folio = document.querySelector(".folio");
  if (folio) observer.observe(folio, { childList: true, subtree: true });
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  window.addEventListener(routeEvent, callback);
  return () => {
    observer.disconnect();
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
    window.removeEventListener(routeEvent, callback);
  };
}

function readLocation() {
  return document.querySelector("[data-not-found]")
    ? "missing"
    : window.location.hash;
}

export function FolioNavigation() {
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const hash = useSyncExternalStore(subscribe, readLocation, () => "");
  useEffect(() => {
    window.dispatchEvent(new Event(routeEvent));
  }, [pathname]);
  const active =
    hash === "missing"
      ? undefined
      : links.find(({ href }) => {
          if (href === "/about")
            return (
              pathname === sitePages.profile.href ||
              (pathname === "/about" && hash !== "#d-mail")
            );
          if (href === sitePages.contact.href)
            return pathname === "/about" && hash === "#d-mail";
          return pathname === href || pathname.startsWith(href + "/");
        })?.href;
  useLayoutEffect(() => {
    const masthead = nav.current?.closest<HTMLElement>(".folio-head");
    if (!masthead) return;
    const root = document.documentElement;
    const measure = () => {
      root.style.setProperty(
        "--masthead-clearance",
        Math.ceil(masthead.getBoundingClientRect().height + 9) + "px"
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(masthead);
    measure();
    return () => {
      observer.disconnect();
      root.style.removeProperty("--masthead-clearance");
    };
  }, []);
  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: Event) {
      if (
        event.target instanceof Node &&
        !toggle.current?.contains(event.target) &&
        !nav.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus({ preventScroll: true });
    }
    function dismissOnDesktop() {
      if (!toggle.current?.getClientRects().length) setOpen(false);
    }
    const dismissOnHistory = () => setOpen(false);

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    window.addEventListener("resize", dismissOnDesktop);
    window.addEventListener("popstate", dismissOnHistory);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
      window.removeEventListener("resize", dismissOnDesktop);
      window.removeEventListener("popstate", dismissOnHistory);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="folio-menu-toggle editorial-key scoop"
        ref={toggle}
        aria-controls="folio-primary-nav"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Menu
        <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true">
          <path
            d="m1 1 5 5 5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </button>
      <nav
        ref={nav}
        id="folio-primary-nav"
        className="folio-nav"
        aria-label="Primary"
        data-open={open}
      >
        {links.map(({ href, label }, index) => (
          <Link
            prefetch={false}
            scroll={href.includes("#")}
            href={href}
            key={href}
            aria-current={active === href ? "page" : undefined}
            onNavigate={(event) => {
              if (open) {
                if (document.activeElement?.matches(":focus-visible")) {
                  toggle.current?.focus({ preventScroll: true });
                }
                setOpen(false);
              }
              const [path, anchor] = href.split("#");
              if (pathname !== path) return;
              if (anchor) {
                event.preventDefault();
                window.location.hash = anchor;
              } else if (window.location.hash) {
                event.preventDefault();
                window.history.pushState(null, "", href);
                window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                window.dispatchEvent(new HashChangeEvent("hashchange"));
              }
            }}
          >
            <span className="index-number">0{index + 1}</span>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
