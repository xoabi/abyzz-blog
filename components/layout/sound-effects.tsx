"use client";

import { sfx } from "@/lib/sfx";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

function useSoundEnabled() {
  return useSyncExternalStore(sfx.subscribe, sfx.isEnabled, () => false);
}

export function SoundToggle() {
  const enabled = useSoundEnabled();
  const Icon = enabled ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      className="button header-sound cursor-target"
      data-sfx="custom"
      aria-label="Sound effects"
      aria-pressed={enabled}
      title={enabled ? "Mute sound effects" : "Enable sound effects"}
      onClick={() => {
        const next = !sfx.isEnabled();
        sfx.setEnabled(next);
        if (next) sfx.play("confirm");
      }}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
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
      const link = event.target.closest(".folio-head a[href]");
      if (
        link &&
        !(
          event.relatedTarget instanceof Node &&
          link.contains(event.relatedTarget)
        )
      ) {
        sfx.play("tick");
      }
    }

    function onFocus(event: FocusEvent) {
      if (
        event.target instanceof HTMLAnchorElement &&
        event.target.matches("[href]:focus-visible")
      ) {
        sfx.play("tick");
      }
    }

    function onPress(event: PointerEvent) {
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
