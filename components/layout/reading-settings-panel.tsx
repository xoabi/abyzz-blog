"use client";

import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useReducedMotion } from "@/lib/reduced-motion";
import { READING_DEFAULTS, type ReadingSettings } from "@/lib/reading-settings";
import { sfx } from "@/lib/sfx";
import {
  updateReadingSettings,
  useReadingSettings,
} from "./reading-preferences";
import { announceOverlay, overlayOpened } from "./overlay-events";
import "./reading-settings.css";

const toggles = [
  ["bold", "Bold prose"],
  ["reduced", "Reduced motion"],
  ["background", "Background art"],
  ["cursor", "Cursor trace"],
  ["sound", "Sound"],
] as const;

function Range({
  id,
  label,
  value,
  min,
  max,
  step,
  change,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  change: (value: number) => void;
}) {
  return (
    <div className="settings-range">
      <label className="settings-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => change(event.currentTarget.valueAsNumber)}
      />
    </div>
  );
}

export function ReadingSettingsPanel({ artwork }: { artwork: ReactNode }) {
  const settings = useReadingSettings();
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const badge = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeKey = useRef<HTMLButtonElement>(null);
  const lastPath = useRef(pathname);
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const closeTimer = useRef<number>(undefined);
  const restoreBadge = useRef(true);
  const open = phase !== "closed";
  const finishClose = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = undefined;
    setPhase("closed");
    if (restoreBadge.current) badge.current?.focus({ preventScroll: true });
  }, []);
  const dismiss = useCallback(() => {
    if (phase !== "open" || closeTimer.current !== undefined) return;
    if (reduced) finishClose();
    else {
      setPhase("closing");
      closeTimer.current = window.setTimeout(finishClose, 220);
    }
  }, [phase, reduced, finishClose]);

  useLayoutEffect(() => {
    if (!open) return;
    const panel = dialog.current;
    const anchor = badge.current;
    const head = anchor?.closest(".folio-head");
    if (!panel || !head || !anchor) return;
    function position() {
      if (!panel || !head || !anchor) return;
      const rect = head.getBoundingClientRect();
      const button = anchor.getBoundingClientRect();
      panel.style.setProperty(
        "--settings-top",
        Math.max(button.bottom + 8, rect.bottom + 10) + "px"
      );
      panel.style.setProperty("--settings-anchor", button.right + "px");
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(head);
    observer.observe(anchor);
    window.addEventListener("resize", position);
    panel.show();
    closeKey.current?.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);
  useEffect(() => {
    function closeForPlayer(event: Event) {
      if ((event as CustomEvent).detail !== "player") return;
      restoreBadge.current = false;
      dismiss();
    }
    document.addEventListener(overlayOpened, closeForPlayer);
    return () => document.removeEventListener(overlayOpened, closeForPlayer);
  }, [dismiss]);
  const [turn, setTurn] = useState(0);

  function gearSpeed(faster: boolean) {
    const animation = badge.current
      ?.querySelector(".badge-gear")
      ?.getAnimations()
      .find(
        (effect) =>
          effect instanceof CSSAnimation &&
          effect.animationName === "badge-idle"
      );
    animation?.updatePlaybackRate(faster ? 3 : 1);
  }

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const frame = requestAnimationFrame(() => setTurn((value) => value + 45));
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  const panelRoute = useRef(pathname);
  useEffect(() => {
    if (panelRoute.current === pathname) return;
    panelRoute.current = pathname;
    const frame = requestAnimationFrame(dismiss);
    return () => cancelAnimationFrame(frame);
  }, [pathname, dismiss]);

  useEffect(() => {
    if (phase !== "open") return;
    let onBadge = false;
    function pointer(event: PointerEvent) {
      const target = event.target as Node;
      onBadge = !!badge.current?.contains(target);
      if (!onBadge && !dialog.current?.contains(target)) dismiss();
    }
    function focus(event: FocusEvent) {
      const target = event.target as Node;
      if (
        !dialog.current?.contains(target) &&
        !(onBadge && badge.current?.contains(target))
      )
        dismiss();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      dismiss();
    }
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("focusin", focus);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("keydown", escape);
    };
  }, [phase, dismiss]);

  function change<K extends keyof ReadingSettings>(
    key: K,
    value: ReadingSettings[K]
  ) {
    updateReadingSettings({ ...settings, [key]: value });
  }

  function togglePanel() {
    setTurn((value) => value + 90);
    sfx.play("press");
    if (phase === "open") dismiss();
    else if (phase === "closed") {
      announceOverlay("settings");
      restoreBadge.current = true;
      setPhase("open");
    }
  }

  return (
    <>
      <button
        type="button"
        className="lab-badge"
        ref={badge}
        aria-label="Reading settings"
        aria-controls="reading-settings"
        aria-expanded={open}
        style={
          { "--badge-turn": (reduced ? 0 : turn) + "deg" } as CSSProperties
        }
        onClick={togglePanel}
        data-sfx="custom"
        onPointerEnter={() => gearSpeed(true)}
        onPointerLeave={() =>
          gearSpeed(badge.current?.matches(":focus") ?? false)
        }
        onFocus={() => gearSpeed(true)}
        onBlur={() => gearSpeed(badge.current?.matches(":hover") ?? false)}
      >
        {artwork}
      </button>
      {open &&
        createPortal(
          <dialog
            id="reading-settings"
            className="settings-panel scoop"
            ref={dialog}
            aria-labelledby="reading-settings-title"
            data-closing={phase === "closing"}
            inert={phase === "closing"}
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget && phase === "closing")
                finishClose();
            }}
            onCancel={(event) => {
              event.preventDefault();
              dismiss();
            }}
          >
            <div className="settings-heading">
              <h2 id="reading-settings-title">Reading settings</h2>
              <button
                type="button"
                className="settings-key settings-close scoop"
                aria-label="Close"
                ref={closeKey}
                onClick={dismiss}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="m5 5 14 14M19 5 5 19"
                    strokeWidth="2.4"
                    stroke="currentColor"
                  />
                </svg>
              </button>
            </div>
            <div className="settings-label" id="settings-size">
              Text size
            </div>
            <div
              className="settings-options settings-stepper"
              role="group"
              aria-labelledby="settings-size"
            >
              <button
                type="button"
                className="settings-key scoop"
                aria-label="A− Decrease text size"
                disabled={settings.size <= 85}
                onClick={() => change("size", settings.size - 5)}
              >
                A−
              </button>
              <output
                className="index-number"
                aria-label="Text size"
                aria-live="polite"
              >
                <span key={settings.size}>{settings.size}%</span>
              </output>
              <button
                type="button"
                className="settings-key scoop"
                aria-label="A+ Increase text size"
                disabled={settings.size >= 140}
                onClick={() => change("size", settings.size + 5)}
              >
                A+
              </button>
            </div>
            <Range
              id="line-spacing"
              label="Line spacing"
              value={settings.leading}
              min={1.35}
              max={1.9}
              step={0.01}
              change={(value) => change("leading", value)}
            />
            <Range
              id="letter-spacing"
              label="Letter spacing"
              value={settings.tracking}
              min={-0.01}
              max={0.06}
              step={0.001}
              change={(value) => change("tracking", value)}
            />
            <div className="settings-label" id="settings-width">
              Text width
            </div>
            <div
              className="settings-options"
              role="group"
              aria-labelledby="settings-width"
            >
              {(["Narrow", "Standard", "Wide"] as const).map((width) => (
                <button
                  type="button"
                  key={width}
                  className="settings-key scoop"
                  aria-pressed={settings.width === width}
                  onClick={() => change("width", width)}
                >
                  {width}
                </button>
              ))}
            </div>
            <div className="settings-label" id="settings-field">
              Attractor field
            </div>
            <div
              className="settings-options"
              role="group"
              aria-labelledby="settings-field"
            >
              <button
                type="button"
                className="settings-key scoop"
                aria-pressed={settings.field === "Alpha"}
                onClick={() => change("field", "Alpha")}
              >
                Alpha orange
              </button>
              <button
                type="button"
                className="settings-key scoop"
                aria-pressed={settings.field === "Beta"}
                onClick={() => change("field", "Beta")}
              >
                Beta red
              </button>
            </div>
            <div className="settings-switches">
              {toggles.map(([key, label]) => (
                <div className="settings-switch-row" key={key}>
                  <span id={`settings-${key}`}>{label}</span>
                  <button
                    type="button"
                    className="settings-switch"
                    role="switch"
                    aria-labelledby={`settings-${key}`}
                    aria-checked={settings[key]}
                    onClick={() => change(key, !settings[key])}
                  >
                    <span className="scoop" />
                  </button>
                </div>
              ))}
            </div>
            <p className="settings-preview">
              Preview: a timeline is only as good as its weakest timestamp.
            </p>
            <Range
              id="paragraph-spacing"
              label="Paragraph spacing"
              value={settings.paragraphGap}
              min={0.65}
              max={2}
              step={0.05}
              change={(value) => change("paragraphGap", value)}
            />
            <button
              type="button"
              className="settings-key settings-reset scoop"
              onClick={() => updateReadingSettings(READING_DEFAULTS)}
            >
              Reset
            </button>
          </dialog>,
          document.body
        )}
    </>
  );
}
