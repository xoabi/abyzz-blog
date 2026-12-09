import type { ReactNode } from "react";

import { ContactButton } from "./contact-button";
import { SakugaPress } from "@/components/ui/sakuga-press";

export function ContactCard(): ReactNode {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();

  return (
    <section
      id="d-mail"
      data-no-trace
      data-spine="D-Mail"
      aria-labelledby="d-mail-heading"
      className="d-mail-ticket scoop"
    >
      <h2 id="d-mail-heading">D-Mail</h2>
      <p className="editorial-lead reading-measure">
        {email
          ? "Open a draft in your email app."
          : "The email action opens a blank draft."}
      </p>
      <SakugaPress>
        <ContactButton email={email} />
      </SakugaPress>
    </section>
  );
}
