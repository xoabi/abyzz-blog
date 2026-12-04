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
      className="panel mt-14 p-5 sm:p-7"
    >
      <h2
        id="d-mail-heading"
        className="text-section font-semibold tracking-tight"
      >
        D-Mail
      </h2>
      <p className="text-body text-ink-dim mt-3 max-w-prose leading-relaxed">
        {email
          ? "Open a draft in your email app."
          : "The email action opens a blank draft. You can find me on GitHub."}
      </p>
      {email && (
        <p className="text-caption text-ink-dim mt-3 font-mono break-all">
          {email}
        </p>
      )}
      <div className="mt-5">
        <ContactCardCtas email={email} />
      </div>
    </section>
  );
}
