import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

function StubLabel({
  children,
  tail,
}: {
  children: ReactNode;
  tail?: ReactNode;
}) {
  return (
    <>
      <span className="stub-label">{children}</span>
      <span className="stub-tail" aria-hidden="true">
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
    <StubLink
      href={href}
      secondary
      external
      accessibleName={
        (accessibleName ?? String(label)) + " (opens in a new tab)"
      }
    >
      {label}
    </StubLink>
  );
}

export function StubLink({
  href,
  children,
  prefetch,
  secondary = false,
  external = false,
  accessibleName,
}: {
  href: string;
  children: ReactNode;
  prefetch?: boolean;
  secondary?: boolean;
  external?: boolean;
  accessibleName?: string;
}) {
  const className = secondary ? "stub stub-secondary" : "stub";
  const label = <StubLabel>{children}</StubLabel>;
  return external || href.startsWith("mailto:") ? (
    <a
      href={href}
      className={className}
      aria-label={accessibleName}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {label}
    </a>
  ) : (
    <Link
      href={href}
      className={className}
      aria-label={accessibleName}
      prefetch={prefetch ?? false}
      scroll={href.includes("#")}
    >
      {label}
    </Link>
  );
}

export function StubButton({
  children,
  tail,
  ...props
}: Omit<ComponentPropsWithoutRef<"button">, "className"> & {
  tail?: ReactNode;
}) {
  return (
    <button {...props} className="stub stub-secondary">
      <StubLabel tail={tail}>{children}</StubLabel>
    </button>
  );
}
