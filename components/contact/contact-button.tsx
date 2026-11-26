import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

export function ContactButton({
  email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim(),
}: {
  email?: string | undefined;
}): ReactNode {
  return (
    <a
      className="button button-primary cursor-target gap-2"
      href={`mailto:${email ?? ""}`}
    >
      Send D-Mail
      <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
}
