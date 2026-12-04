"use client";

import { sfx } from "@/lib/sfx";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import styles from "./reading.module.css";

export function CodeBlock({ children, ...props }: ComponentProps<"pre">) {
  const pre = useRef<HTMLPreElement>(null);
  const timer = useRef<number>(undefined);
  const attempt = useRef(0);
  const [result, setResult] = useState({ status: "idle", id: 0 });

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      attempt.current++;
    },
    []
  );

  async function copyCode() {
    const code = pre.current?.textContent;
    if (!code) return;
    const id = ++attempt.current;
    window.clearTimeout(timer.current);
    let status = "copied";
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      status = "failed";
    }
    if (id !== attempt.current) return;

    setResult({ status, id });
    sfx.play(status === "copied" ? "confirm" : "error");
    timer.current = window.setTimeout(
      () => setResult({ status: "idle", id }),
      1800
    );
  }

  const label =
    result.status === "copied"
      ? "Copied"
      : result.status === "failed"
        ? "Copy failed"
        : "Copy code";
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
          onClick={copyCode}
        >
          {label}
          {result.status === "copied" && (
            <svg
              key={result.id}
              width="16"
              height="16"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path d="m2.5 8 3.4 3.4 7.6-7.6" pathLength="1" />
            </svg>
          )}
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
