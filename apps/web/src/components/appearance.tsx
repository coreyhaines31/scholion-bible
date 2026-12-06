"use client";

import { useId, useRef, useSyncExternalStore } from "react";
import { X } from "lucide-react";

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
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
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
    <>
      <button
        className={
          label ? "reader-menu-action" : "icon-button appearance-button"
        }
        aria-label="Reading appearance"
        onClick={() => dialog.current?.showModal()}
      >
        <span className="appearance-symbol" aria-hidden="true">
          Aa
        </span>
        {label}
      </button>
      <dialog
        className="appearance-dialog"
        ref={dialog}
        aria-labelledby={`${id}-title`}
      >
        <div className="dialog-top">
          <h2 id={`${id}-title`}>Make room to read.</h2>
          <button
            className="icon-button"
            aria-label="Close appearance"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <p className="muted appearance-intro">
          Choose the page that feels most comfortable.
        </p>
        <fieldset className="appearance-group">
          <legend>Page</legend>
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
                <small>
                  {theme === "light"
                    ? "Quiet off-white"
                    : theme === "sepia"
                      ? "Warm paper"
                      : theme === "slate"
                        ? "Cool & soft"
                        : "After hours"}
                </small>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="appearance-group">
          <legend>Reading type</legend>
          <div className="font-choices">
            {[
              ["classic", "Classic", "Georgia"],
              ["literary", "Literary", "Crimson Pro"],
              ["clear", "Clear", "Instrument Sans"],
            ].map(([font, title, name]) => (
              <button
                className="font-choice"
                key={font}
                data-reading-font={font}
                aria-pressed={settings.font === font}
                onClick={() => update({ font })}
              >
                <span className="font-sample">Aa</span>
                <strong>{title}</strong>
                <small>{name}</small>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="settings-fields">
          <label className="text-size-control" htmlFor={`${id}-text-size`}>
            Text size <output>{settings.size} px</output>
            <input
              id={`${id}-text-size`}
              type="range"
              min="18"
              max="34"
              step="1"
              value={settings.size}
              onChange={(event) => update({ size: Number(event.target.value) })}
            />
          </label>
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
        <div className="appearance-sample">
          <p>In Him was life, and that life was the light of men.</p>
          <span>John 1:4 · BSB</span>
        </div>
        <div className="appearance-footer">
          <button className="text-link" onClick={() => update(defaults)}>
            Reset
          </button>
          <button
            className="button primary"
            onClick={() => dialog.current?.close()}
          >
            Done
          </button>
        </div>
      </dialog>
    </>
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
