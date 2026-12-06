import { StubLink } from "@/components/ui/stub-link";
import type { ReactNode } from "react";

export function ContactButton({
  email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim(),
}: {
  email?: string | undefined;
}): ReactNode {
  return <StubLink href={`mailto:${email ?? ""}`}>Send D-Mail</StubLink>;
}
