"use client";

import { ClipboardCheck } from "@/components/ui/clipboard-check";
import { useClipboardFeedback } from "@/lib/use-clipboard-feedback";
import { useRef, type ComponentProps } from "react";
import styles from "./reading.module.css";

export function CodeBlock({ children, ...props }: ComponentProps<"pre">) {
  const pre = useRef<HTMLPreElement>(null);
  const { result, feedback, copy } = useClipboardFeedback();
  const label = feedback || "Copy code";
  return (
    <div
      className={`${styles.codeBlock} scoop`}
      data-copy={result.status}
      data-no-trace
    >
      <div className={styles.codeToolbar}>
        <span role="status" aria-live="polite" className="sr-only">
          {result.status !== "idle" && label}
        </span>
        <button
          type="button"
          data-sfx="feedback"
          className={`${styles.copyButton} scoop`}
          onClick={() => void copy(pre.current?.textContent ?? "")}
        >
          {label}
          {result.status === "copied" && <ClipboardCheck key={result.id} />}
        </button>
      </div>
      {result.status === "copied" && (
        <span key={result.id} className={styles.codeWipe} aria-hidden="true" />
      )}
      <pre {...props} ref={pre} tabIndex={0} aria-label="Code block">
        {children}
      </pre>
    </div>
  );
}
