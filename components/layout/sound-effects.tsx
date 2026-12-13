"use client";

import { sfx } from "@/lib/sfx";
import { useEffect, useSyncExternalStore } from "react";

function useSoundEnabled() {
  return useSyncExternalStore(sfx.subscribe, sfx.isEnabled, () => false);
}

function soundControl(event: MouseEvent) {
  if (
    !event.isTrusted ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  ) {
    return null;
  }
  const control = event.target.closest<HTMLElement>(
    "button:not(:disabled), a.button[href], a.stub[href]"
  );
  return control?.closest('[aria-disabled="true"], [inert]') ? null : control;
}

export function SoundInteractions() {
  const enabled = useSoundEnabled();

  useEffect(() => {
    if (!enabled) return;
    const mouseHover = window.matchMedia("(hover: hover) and (pointer: fine)");

    function onPointerOver(event: PointerEvent) {
      if (
        event.pointerType !== "mouse" ||
        !mouseHover.matches ||
        !(event.target instanceof Element)
      )
        return;
      const link = event.target.closest(".folio-head a[href], .stub");
      if (
        link &&
        !(
          event.relatedTarget instanceof Node &&
          link.contains(event.relatedTarget)
        )
      ) {
        sfx.play(link.matches(".folio-brand") ? "signature" : "tick");
      }
    }

    function onFocus(event: FocusEvent) {
      if (
        event.target instanceof HTMLElement &&
        event.target.matches("a[href]:focus-visible, button.stub:focus-visible")
      ) {
        sfx.play(event.target.matches(".folio-brand") ? "signature" : "tick");
      }
    }

    function onPress(event: PointerEvent) {
      if (
        event.pointerType === "touch" &&
        event.target instanceof Element &&
        event.target.closest(".folio-brand")
      )
        sfx.play("signature");
      const control = soundControl(event);
      if (control && control.dataset.sfx !== "custom") sfx.play("press");
    }

    function onClick(event: MouseEvent) {
      const control = soundControl(event);
      if (control && !control.dataset.sfx) sfx.play("confirm");
    }

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("focusin", onFocus);
    document.addEventListener("pointerdown", onPress, { passive: true });
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("click", onClick);
    };
  }, [enabled]);

  return null;
}
