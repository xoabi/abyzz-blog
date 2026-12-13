"use client";
import { useState } from "react";
import { READING_DEFAULTS, type ReadingSettings } from "@/lib/reading-settings";
import {
  updateReadingSettings,
  useReadingSettings,
} from "./reading-preferences";

const toggles = [
  ["bold", "Bold prose"],
  ["reduced", "Reduced motion"],
  ["background", "Background art"],
  ["cursor", "Custom cursor"],
  ["sound", "Sound"],
] as const;
const sections = ["Text", "Spacing", "Display"] as const;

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
    <div className="settings-range" data-settings-section="Spacing">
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

export default function ReadingControls() {
  const settings = useReadingSettings();
  const [section, setSection] = useState<(typeof sections)[number]>("Text");
  function change<K extends keyof ReadingSettings>(
    key: K,
    value: ReadingSettings[K]
  ) {
    updateReadingSettings({ ...settings, [key]: value });
  }

  return (
    <div className="settings-controls" data-settings-view={section}>
      <div
        className="settings-sections"
        role="group"
        aria-label="Settings section"
      >
        {sections.map((name) => (
          <button
            key={name}
            type="button"
            className="settings-key scoop"
            aria-pressed={section === name}
            onClick={(event) => {
              setSection(name);
              event.currentTarget.closest(".settings-content")?.scrollTo(0, 0);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="settings-text-row" data-settings-section="Text">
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
      <div className="settings-text-row" data-settings-section="Text">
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
      </div>
      <div data-settings-section="Display">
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
      </div>
      <div className="settings-switches">
        {toggles.map(([key, label]) => (
          <div
            className="settings-switch-row"
            data-settings-section={key === "bold" ? "Text" : "Display"}
            key={key}
          >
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
        data-settings-section="Display"
        onClick={() => updateReadingSettings(READING_DEFAULTS)}
      >
        Reset
      </button>
    </div>
  );
}
