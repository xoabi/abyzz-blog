"use client";

import { SakugaPress } from "@/components/ui/sakuga-press";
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
            className="button cursor-target"
            type="button"
            data-sfx="feedback"
            onPointerEnter={prefetchToast}
            onFocus={prefetchToast}
            onClick={copyEmail}
          >
            Copy email
          </button>
        )}
        <a className="button cursor-target" href="https://github.com/xoabi">
          GitHub
        </a>
      </div>
      <p
        ref={status}
        role="status"
        className="text-caption text-ink-dim mt-2 min-h-10 sm:min-h-5"
      >
        {feedback}
      </p>
      <sakuga-toast ref={toast} effect-only="" hidden aria-hidden="true" />
    </>
  );
}
