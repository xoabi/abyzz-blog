"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { sitePages } from "@/lib/site-pages";

const links = [
  sitePages.archive,
  sitePages.operations,
  sitePages.projects,
  { href: "/about", label: "About" },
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
  return (
    <nav ref={nav} className="folio-nav" aria-label="Primary">
      {links.map(({ href, label }, index) => (
        <Link
          prefetch={false}
          scroll={href.includes("#")}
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
    </nav>
  );
}
