"use client";

import { SakugaPress } from "@/components/ui/sakuga-press";
import { StubLabel } from "@/components/ui/stub-link";
import { withSakuga } from "@/lib/sakuga-lazy";
import { sfx } from "@/lib/sfx";
import type { SakugaFeedbackKind, SakugaToastElement } from "@/types/sakuga";
import { useRef, useState, type ReactNode } from "react";

import { ContactButton } from "./contact-button";

export function ContactCardCtas({
  email,
}: {
  email?: string | undefined;
}): ReactNode {
  const [feedback, setFeedback] = useState("");
  const status = useRef<HTMLParagraphElement>(null);
  const toast = useRef<SakugaToastElement>(null);
  const feedbackRevision = useRef(0);

  function prefetchToast() {
    withSakuga(({ prepareSakuga }) => prepareSakuga("toast"));
  }

  function showFeedback(text: string, kind: SakugaFeedbackKind) {
    setFeedback(text);
    const revision = ++feedbackRevision.current;
    withSakuga(({ playSakuga }) =>
      playSakuga("toast", () => {
        const anchor = status.current;
        if (anchor?.isConnected && revision === feedbackRevision.current) {
          toast.current?.showAt?.(anchor, kind);
        }
      })
    );
  }

  async function copyEmail(): Promise<void> {
    if (!email) return;

    try {
      await navigator.clipboard.writeText(email);
      showFeedback("Email address copied.", "success");
      sfx.play("confirm");
    } catch {
      showFeedback("Could not copy. Select the address above.", "error");
      sfx.play("error");
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <SakugaPress
          onApproach={prefetchToast}
          onAction={() => showFeedback("Continue in your email app.", "info")}
        >
          <ContactButton email={email} />
        </SakugaPress>
        {email && (
          <button
            className="stub stub-secondary scoop"
            type="button"
            data-sfx="feedback"
            onPointerEnter={prefetchToast}
            onFocus={prefetchToast}
            onClick={copyEmail}
          >
            <StubLabel>Copy email</StubLabel>
          </button>
        )}
        <a
          className="stub stub-secondary scoop"
          href="https://github.com/xoabi"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub xoabi (opens in a new tab)"
        >
          <StubLabel>GitHub{"  "}xoabi</StubLabel>
        </a>
      </div>
      <p ref={status} role="status" className="ticket-status">
        {feedback}
      </p>
      <sakuga-toast ref={toast} effect-only="" hidden aria-hidden="true" />
    </>
  );
}
