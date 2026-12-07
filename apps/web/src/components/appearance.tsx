"use client";

import { useSyncExternalStore } from "react";
import { ArrowLeft, Minus, Plus, X } from "lucide-react";
import { usePopover } from "./use-popover";
import { ChoiceSelect } from "./choice-select";

const defaults = {
  theme: "light",
  font: "classic",
  size: 24,
  lines: false,
  justify: false,
  red: false,
};
const key = "scholion.appearance.v1";
const initial = JSON.stringify(defaults);
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("scholion-appearance", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("scholion-appearance", callback);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(key) ?? initial;
  } catch {
    return initial;
  }
}
export function Appearance({ label }: { label?: string } = {}) {
  const { id, trigger, content, position } = usePopover();
  return (
    <>
      <button
        ref={trigger}
        className={
          label ? "reader-menu-action" : "icon-button appearance-button"
        }
        aria-label="Reading appearance"
        popoverTarget={id}
      >
        <span className="appearance-symbol" aria-hidden="true">
          Aa
        </span>
        {label}
      </button>
      <div
        id={id}
        ref={content}
        popover="auto"
        className="reader-popover appearance-popover"
        onToggle={position}
        role="dialog"
        aria-label="Reading appearance"
      >
        <AppearanceControls onDone={() => content.current?.hidePopover()} />
      </div>
    </>
  );
}
export function AppearanceControls({
  onDone,
  onBack,
}: {
  onDone: () => void;
  onBack?: () => void;
}) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => initial);
  let settings = defaults;
  try {
    settings = { ...defaults, ...JSON.parse(raw) };
  } catch {
    /* Invalid local preferences use the readable default. */
  }
  function update(patch: Partial<typeof defaults>) {
    const next = { ...settings, ...patch };
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* The current tab still applies the preference. */
    }
    applyAppearance(next);
    window.dispatchEvent(new Event("scholion-appearance"));
  }
  return (
    <div className="appearance-controls" aria-label="Reading appearance">
      <div className="popover-heading">
        {onBack && (
          <button
            className="icon-button"
            aria-label="Back to reading menu"
            onClick={onBack}
          >
            <ArrowLeft size={17} />
          </button>
        )}
        <h2>Reading appearance</h2>
        <button
          className="icon-button"
          aria-label="Close appearance"
          onClick={onDone}
        >
          <X size={20} />
        </button>
      </div>
      <fieldset className="appearance-group">
        <legend className="sr-only">Page theme</legend>
        <div className="theme-choices">
          {["light", "sepia", "slate", "dark"].map((theme) => (
            <button
              key={theme}
              data-theme={theme}
              className="theme-choice"
              aria-pressed={settings.theme === theme}
              onClick={() => update({ theme })}
            >
              <strong>{theme[0].toUpperCase() + theme.slice(1)}</strong>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="appearance-typeface">
        Typeface
        <ChoiceSelect
          label="Reading typeface"
          value={settings.font}
          onValueChange={(font) => update({ font })}
          options={[
            { value: "classic", label: "Georgia" },
            { value: "literary", label: "Crimson Pro" },
            { value: "clear", label: "Instrument Sans" },
          ]}
        />
      </div>
      <div className="settings-fields">
        <div className="appearance-size-row">
          <span>Text size</span>
          <div className="appearance-size" aria-label="Text size">
            <button
              className="icon-button"
              aria-label="Decrease text size"
              disabled={settings.size <= 18}
              onClick={() => update({ size: Math.max(18, settings.size - 1) })}
            >
              <Minus size={17} />
            </button>
            <output aria-live="polite">{settings.size} px</output>
            <button
              className="icon-button"
              aria-label="Increase text size"
              disabled={settings.size >= 34}
              onClick={() => update({ size: Math.min(34, settings.size + 1) })}
            >
              <Plus size={17} />
            </button>
          </div>
        </div>
        <label className="settings-toggle">
          <input
            type="checkbox"
            checked={settings.lines}
            onChange={(event) => update({ lines: event.target.checked })}
          />{" "}
          Verse per line
        </label>
        <label className="settings-toggle">
          <input
            type="checkbox"
            checked={settings.justify}
            onChange={(event) => update({ justify: event.target.checked })}
          />{" "}
          Justify paragraphs
        </label>
      </div>
      <div className="appearance-footer">
        <button className="text-link" onClick={() => update(defaults)}>
          Reset
        </button>
        <button className="button primary" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}

function applyAppearance(value: typeof defaults) {
  const root = document.documentElement;
  root.dataset.theme = ["light", "sepia", "slate", "dark"].includes(value.theme)
    ? value.theme
    : "light";
  root.dataset.readingFont = ["classic", "literary", "clear"].includes(
    value.font,
  )
    ? value.font
    : "classic";
  root.style.setProperty(
    "--read-size",
    `${Math.max(18, Math.min(34, Number(value.size) || 24))}px`,
  );
  root.dataset.verseLines = String(Boolean(value.lines));
  root.dataset.justify = String(Boolean(value.justify));
  root.dataset.redLetters = String(Boolean(value.red));
}

export const appearanceScript = `(function(){try{var v=JSON.parse(localStorage.getItem('${key}')||'{}'),r=document.documentElement;r.dataset.theme=['light','sepia','slate','dark'].includes(v.theme)?v.theme:'light';r.dataset.readingFont=['classic','literary','clear'].includes(v.font)?v.font:'classic';r.style.setProperty('--read-size',Math.max(18,Math.min(34,Number(v.size)||24))+'px');r.dataset.verseLines=String(!!v.lines);r.dataset.justify=String(!!v.justify);r.dataset.redLetters=String(!!v.red)}catch(e){}})()`;
