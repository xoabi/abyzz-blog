"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { announceOverlay } from "./overlay-events";

const CreditsList = lazy(() => import("./credits-list"));

export function FooterCredits() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="credits-trigger"
        aria-haspopup="dialog"
        aria-controls="footer-credits"
        onClick={(event) => {
          if (!dialog.current || dialog.current.open) return;
          event.currentTarget.focus({ preventScroll: true });
          announceOverlay("credits");
          dialog.current.showModal();
          setOpen(true);
        }}
      >
        Credits
      </button>
      <dialog
        ref={dialog}
        id="footer-credits"
        className="editorial-credits scoop"
        aria-labelledby="credits-heading"
        data-no-trace
        onClose={() => setOpen(false)}
        onPointerDown={(event) => {
          if (event.target !== event.currentTarget || event.button !== 0)
            return;
          const { top, right, bottom, left } =
            event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < left ||
            event.clientX > right ||
            event.clientY < top ||
            event.clientY > bottom
          )
            event.currentTarget.close();
        }}
      >
        <div className="credits-heading">
          <h2 id="credits-heading">Credits</h2>
          <form method="dialog">
            <button type="submit" className="editorial-key scoop">
              Close
            </button>
          </form>
        </div>
        {open && (
          <Suspense fallback={<p role="status">Loading credits…</p>}>
            <CreditsList />
          </Suspense>
        )}
      </dialog>
    </>
  );
}
