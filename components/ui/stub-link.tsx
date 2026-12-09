import Link from "next/link";
import type { ReactNode } from "react";

export function StubLabel({
  children,
  tail,
}: {
  children: ReactNode;
  tail?: ReactNode;
}) {
  return (
    <>
      <span>{children}</span>
      <span aria-hidden="true">
        {tail ?? (
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
          >
            <path d="M4 12h15M13 6l6 6-6 6" />
          </svg>
        )}
      </span>
    </>
  );
}

export function ExternalStubLink({
  href,
  label,
  accessibleName,
}: {
  href: string;
  label: ReactNode;
  accessibleName?: string;
}) {
  return (
    <a
      href={href}
      className="stub stub-secondary scoop"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={(accessibleName ?? String(label)) + " (opens in a new tab)"}
    >
      <StubLabel>{label}</StubLabel>
    </a>
  );
}

export function StubLink({
  href,
  children,
  prefetch,
}: {
  href: string;
  children: ReactNode;
  prefetch?: boolean;
}) {
  const label = <StubLabel>{children}</StubLabel>;
  return href.startsWith("mailto:") ? (
    <a href={href} className="stub scoop">
      {label}
    </a>
  ) : (
    <Link
      href={href}
      className="stub scoop"
      prefetch={prefetch ?? false}
      scroll={href.includes("#")}
    >
      {label}
    </Link>
  );
}
