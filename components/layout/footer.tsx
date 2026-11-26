import Link from "next/link";
import type { ReactNode } from "react";

export function Footer(): ReactNode {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span id="footer-sign-off">El Psy Kongroo</span>
        <div className="footer-links">
          <Link href="/license" className="text-link">
            Profile
          </Link>
          <Link href="/about#credits" className="text-link">
            Credits
          </Link>
        </div>
      </div>
    </footer>
  );
}
