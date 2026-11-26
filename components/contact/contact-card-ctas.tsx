"use client";

import { sfx } from "@/lib/sfx";
import { useState, type ReactNode } from "react";

import { ContactButton } from "./contact-button";

export function ContactCardCtas({
  email,
}: {
  email?: string | undefined;
}): ReactNode {
  const [feedback, setFeedback] = useState("");

  async function copyEmail(): Promise<void> {
    if (!email) return;

    try {
      await navigator.clipboard.writeText(email);
      setFeedback("Email address copied.");
      sfx.play("confirm");
    } catch {
      setFeedback("Could not copy. Select the address above to copy it.");
      sfx.play("error");
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <ContactButton email={email} />
        {email && (
          <button
            className="button cursor-target"
            type="button"
            data-sfx="feedback"
            onClick={copyEmail}
          >
            Copy email
          </button>
        )}
        <a className="button cursor-target" href="https://github.com/xoabi">
          GitHub
        </a>
      </div>
      <p role="status" className="text-caption text-ink-dim mt-2 min-h-5">
        {feedback}
      </p>
    </>
  );
}
