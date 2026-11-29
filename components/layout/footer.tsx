"use client";

import { sitePages } from "@/lib/site-pages";
import Link from "next/link";
import { useEffect, type ReactNode } from "react";

let greeted = false;

export function Footer(): ReactNode {
  useEffect(() => {
    if (!greeted) {
      console.log("Lab Notes online. El Psy Kongroo.");
      greeted = true;
    }
  }, []);

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span id="footer-sign-off">El Psy Kongroo</span>
        <div className="footer-links">
          <Link
            href={sitePages.profile.href}
            prefetch={false}
            className="text-link"
          >
            {sitePages.profile.label}
          </Link>
          <Link href="/about#credits" prefetch={false} className="text-link">
            Credits
          </Link>
        </div>
      </div>
    </footer>
  );
}
