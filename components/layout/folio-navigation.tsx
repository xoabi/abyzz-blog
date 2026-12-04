"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { sitePages } from "@/lib/site-pages";

const links = [
  sitePages.archive,
  sitePages.operations,
  sitePages.projects,
  { href: "/about", label: "About" },
  sitePages.contact,
];

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  return () => {
    observer.disconnect();
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
  };
}

function readLocation() {
  return document.querySelector("[data-not-found]")
    ? "missing"
    : window.location.hash;
}

export function FolioNavigation() {
  const pathname = usePathname();
  const hash = useSyncExternalStore(subscribe, readLocation, () => "");
  const active =
    hash === "missing"
      ? undefined
      : links.find(({ href }) => {
          if (href === "/about")
            return pathname === "/about" && hash !== "#d-mail";
          if (href === sitePages.contact.href)
            return pathname === "/about" && hash === "#d-mail";
          return pathname === href || pathname.startsWith(href + "/");
        })?.href;
  const nav = useRef<HTMLElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const container = nav.current;
    const bar = indicator.current;
    const link = container?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!container || !bar || !link) return;
    let mounted = true;
    function place() {
      if (!mounted || !container || !bar || !link) return;
      const box = link.getBoundingClientRect();
      const parent = container.getBoundingClientRect();
      bar.style.setProperty("--nav-x", box.left - parent.left + "px");
      bar.style.setProperty("--nav-y", box.bottom - parent.top + "px");
      bar.style.setProperty("--nav-width", String(box.width));
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(container);
    observer.observe(link);
    void document.fonts.ready.then(place);
    document.fonts.addEventListener("loadingdone", place);
    window.addEventListener("resize", place);
    return () => {
      mounted = false;
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", place);
      window.removeEventListener("resize", place);
    };
  }, [active]);

  return (
    <nav ref={nav} className="folio-nav" aria-label="Primary">
      {links.map(({ href, label }, index) => (
        <Link
          href={href}
          key={href}
          aria-current={active === href ? "page" : undefined}
          onNavigate={(event) => {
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
      <span
        ref={indicator}
        className="nav-marker"
        hidden={!active}
        aria-hidden="true"
      >
        <span />
      </span>
    </nav>
  );
}
