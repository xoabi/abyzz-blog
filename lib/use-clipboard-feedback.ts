"use client";

import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/sfx";

export function useClipboardFeedback() {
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

  async function copy(value: string) {
    if (!value) return;
    const id = ++attempt.current;
    window.clearTimeout(timer.current);
    let status = "copied";
    try {
      await navigator.clipboard.writeText(value);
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

  const feedback =
    result.status === "copied"
      ? "Copied"
      : result.status === "failed"
        ? "Copy failed"
        : "";
  return { result, feedback, copy };
}
