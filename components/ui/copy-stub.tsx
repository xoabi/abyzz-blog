"use client";

import type { ReactNode } from "react";
import { useClipboardFeedback } from "@/lib/use-clipboard-feedback";
import { ClipboardCheck } from "./clipboard-check";
import { StubLabel } from "./stub-link";

export function CopyStub({
  value,
  label,
  icon,
  accessibleName,
}: {
  value: string;
  label: string;
  icon?: ReactNode;
  accessibleName: string;
}) {
  const { result, feedback, copy } = useClipboardFeedback();
  return (
    <div className="profile-copy">
      <button
        type="button"
        className="stub stub-secondary scoop"
        data-copy={result.status}
        data-sfx="feedback"
        aria-label={accessibleName}
        onClick={() => void copy(value)}
      >
        <StubLabel
          tail={
            result.status === "copied" ? (
              <ClipboardCheck key={result.id} />
            ) : null
          }
        >
          {icon}
          <span>
            {label}
            <span className="social-handle">{value}</span>
          </span>
        </StubLabel>
      </button>
      <span role="status" className="profile-copy-status">
        {feedback}
      </span>
    </div>
  );
}
