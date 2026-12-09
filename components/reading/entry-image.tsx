"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./reading.module.css";

export function EntryImage({
  src,
  alt,
  width,
  height,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className={styles.imageTrigger}
        aria-label={"Enlarge image: " + alt}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading="lazy"
          unoptimized
        />
      </button>
      {open &&
        createPortal(
          <dialog
            ref={(dialog) => {
              if (dialog && !dialog.open) dialog.showModal();
            }}
            className={styles.lightbox}
            aria-label={alt}
            onClose={() => {
              setOpen(false);
              trigger.current?.focus();
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget)
                event.currentTarget.close();
            }}
          >
            <div className={styles.lightboxPaper + " scoop"}>
              <form method="dialog">
                <button type="submit" className="editorial-key scoop">
                  Close image
                </button>
              </form>
              <Image
                src={src}
                alt={alt}
                width={width}
                height={height}
                unoptimized
              />
            </div>
          </dialog>,
          document.body
        )}
    </>
  );
}
