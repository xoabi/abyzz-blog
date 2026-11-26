"use client";

import { sfx } from "@/lib/sfx";
import { useRef, useState, type ComponentProps } from "react";
import styles from "./reading.module.css";

export function CodeBlock({ children, ...props }: ComponentProps<"pre">) {
  const pre = useRef<HTMLPreElement>(null);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copyCode() {
    const code = pre.current?.textContent;
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
      sfx.play("confirm");
    } catch {
      setStatus("failed");
      sfx.play("error");
    }
  }

  return (
    <div className={styles.codeBlock}>
      <div className={styles.codeToolbar}>
        <span role="status" className="text-caption text-ink-dim">
          {status === "copied" && "Copied"}
          {status === "failed" && "Copy failed"}
        </span>
        <button
          type="button"
          data-sfx="feedback"
          className="button cursor-target"
          onClick={copyCode}
        >
          Copy code
        </button>
      </div>
      <pre {...props} ref={pre} tabIndex={0} aria-label="Code block">
        {children}
      </pre>
    </div>
  );
}
