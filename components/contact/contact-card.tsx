import type { ReactNode } from "react";

import { ContactCardCtas } from "./contact-card-ctas";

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
          : "The email action opens a blank draft. You can find me on GitHub."}
      </p>
      {email && <p className="ticket-address">{email}</p>}
      <ContactCardCtas email={email} />
    </section>
  );
}
