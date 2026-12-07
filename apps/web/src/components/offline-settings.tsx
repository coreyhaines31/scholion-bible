"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Check, RefreshCw } from "lucide-react";
import {
  editions,
  isTranslation,
  translations,
  type Translation,
} from "@/lib/model";
import {
  downloadKey,
  downloadPack,
  getCatalog,
  selectedAssets,
  type Catalog,
} from "@/lib/offline";
import { Appearance } from "./appearance";
import { useWorkspace } from "./workspace-context";
export function OfflineSettings() {
  const { startTour } = useWorkspace();
  const [catalog, setCatalog] = useState<Catalog | null>(null),
    [chosen, setChosen] = useState<Translation[]>(["bsb"]),
    [editionQuery, setEditionQuery] = useState(""),
    [study, setStudy] = useState(true),
    [visuals, setVisuals] = useState(true),
    [status, setStatus] = useState(""),
    [saved, setSaved] = useState<string>(""),
    [running, setRunning] = useState(false),
    [progress, setProgress] = useState({ done: 0, total: 0, bytes: 0 }),
    [usage, setUsage] = useState<number | null>(null),
    [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    let active = true;
    getCatalog().then(
      (value) => {
        if (active) setCatalog(value);
      },
      (error) => {
        if (active) setStatus(error.message);
      },
    );
    try {
      const value = JSON.parse(localStorage.getItem(downloadKey) ?? "null");
      if (value)
        Promise.resolve().then(() => {
          if (active) {
            const savedChoices = Array.isArray(value.translations)
              ? value.translations.filter(
                  (code: string) =>
                    typeof code === "string" && isTranslation(code),
                )
              : [];
            if (savedChoices.length) setChosen(savedChoices);
            setSaved(
              `${value.translations.map((value: string) => value.toUpperCase()).join(", ")} · saved ${new Date(value.updatedAt).toLocaleDateString()}`,
            );
          }
        });
    } catch {
      /* A partial download can be resumed without the status record. */
    }
    navigator.storage?.estimate().then((value) => {
      if (active) setUsage(value.usage ?? 0);
    });
    navigator.serviceWorker?.getRegistration().then((registration) => {
      if (!active || !registration) return;
      if (registration.waiting) setWaiting(registration.waiting);
      registration.addEventListener("updatefound", () =>
        registration.installing?.addEventListener("statechange", () => {
          if (active && registration.waiting) setWaiting(registration.waiting);
        }),
      );
    });
    return () => {
      active = false;
      controller.current?.abort();
    };
  }, []);
  const assets = catalog
      ? selectedAssets(catalog, { translations: chosen, study, visuals })
      : [],
    size = assets.reduce((sum, asset) => sum + asset.bytes, 0);
  async function save() {
    if (!catalog) return;
    setStatus("");
    setRunning(true);
    const abort = new AbortController();
    controller.current = abort;
    try {
      if (!("serviceWorker" in navigator) || !("caches" in window))
        throw new Error("This browser does not support offline downloads.");
      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
      if (!registration.active) {
        let timeout: number | undefined;
        try {
          await Promise.race([
            navigator.serviceWorker.ready,
            new Promise((_, reject) => {
              timeout = window.setTimeout(
                () =>
                  reject(
                    new Error(
                      "The offline reader isn’t ready yet. Reload and try again.",
                    ),
                  ),
                20000,
              );
            }),
          ]);
        } finally {
          window.clearTimeout(timeout);
        }
      }
      const result = await downloadPack(
        catalog,
        { translations: chosen, study, visuals },
        abort.signal,
        (done, total, bytes) => setProgress({ done, total, bytes }),
      );
      setSaved(
        `${result.translations.map((value) => value.toUpperCase()).join(", ")} · saved today`,
      );
      setStatus(
        "Ready for offline reading. Your selected text and tools are saved.",
      );
      const estimate = await navigator.storage.estimate();
      setUsage(estimate.usage ?? 0);
    } catch (error) {
      setStatus(
        abort.signal.aborted
          ? "Download paused. Save again to resume the files already checked."
          : error instanceof Error
            ? error.message
            : "The download couldn’t finish. Save again to resume.",
      );
    } finally {
      setRunning(false);
    }
  }
  return (
    <>
      <section className="settings-section">
        <div className="section-head">
          <div>
            <h2>Offline reading</h2>
          </div>
          <Download size={25} />
        </div>
        <p className="muted">
          Save translations and study sources for reading without a connection.
        </p>
        {saved && (
          <p className="download-saved">
            <Check size={17} />
            {saved}
          </p>
        )}
        <fieldset className="download-translations" disabled={running}>
          <legend>Translations</legend>
          <div className="download-edition-filter search-form">
            <input
              type="search"
              aria-label="Find editions to save offline"
              placeholder="Find a translation…"
              value={editionQuery}
              onChange={(event) => setEditionQuery(event.target.value)}
            />
          </div>
          <div className="download-edition-list">
            {Object.entries(translations)
              .filter(([code, name]) =>
                `${code} ${name}`
                  .toLowerCase()
                  .includes(editionQuery.trim().toLowerCase()),
              )
              .map(([code, name]) => (
                <label key={code}>
                  <input
                    type="checkbox"
                    checked={chosen.includes(code as Translation)}
                    onChange={(event) =>
                      setChosen(
                        event.target.checked
                          ? [...chosen, code as Translation]
                          : chosen.filter((value) => value !== code),
                      )
                    }
                  />
                  <span>
                    <strong>
                      {editions[code as Translation].abbreviation}
                    </strong>
                    <small>{name}</small>
                  </span>
                </label>
              ))}
          </div>
        </fieldset>
        <div className="download-options">
          <label>
            <input
              disabled={running}
              type="checkbox"
              checked={study}
              onChange={(event) => setStudy(event.target.checked)}
            />
            <span>
              Study tools
              <small>
                Word alignments, lexicons, cross-references, and Matthew Henry.
              </small>
            </span>
          </label>
          <label>
            <input
              disabled={running}
              type="checkbox"
              checked={visuals}
              onChange={(event) => setVisuals(event.target.checked)}
            />
            <span>
              Maps & art
              <small>
                Places, geographic maps, and the curated image library.
              </small>
            </span>
          </label>
        </div>
        <p className="source-credit">
          {catalog
            ? `${(size / 1_000_000).toFixed(1)} MB · ${assets.length.toLocaleString()} source files. Downloads can be paused and resumed.`
            : "Loading the source catalog…"}
        </p>
        <div className="hero-actions">
          <button
            className="button primary"
            disabled={running || !catalog || !chosen.length}
            onClick={save}
          >
            <Download size={17} />
            {running ? "Saving…" : "Save for offline reading"}
          </button>
          {running && (
            <button
              className="button"
              onClick={() => controller.current?.abort()}
            >
              Pause download
            </button>
          )}
        </div>
        {running && (
          <div className="download-progress">
            <progress
              value={progress.done}
              max={progress.total || 1}
              aria-label="Offline download progress"
            />
            <p>
              {progress.done.toLocaleString()} of{" "}
              {progress.total.toLocaleString()} files ·{" "}
              {(progress.bytes / 1_000_000).toFixed(1)} MB
            </p>
          </div>
        )}
        <p className="form-message" role="status">
          {status}
        </p>
        {usage !== null && (
          <p className="source-credit">
            This site uses about {(usage / 1_000_000).toFixed(1)} MB of browser
            storage. Downloads are kept by this browser;{" "}
            <a href="/library">export your notes</a> for a separate backup.
          </p>
        )}
        {waiting && (
          <button
            className="button"
            onClick={() => {
              navigator.serviceWorker.addEventListener(
                "controllerchange",
                () => window.location.reload(),
                { once: true },
              );
              waiting.postMessage({ type: "ACTIVATE_UPDATE" });
            }}
          >
            <RefreshCw size={17} />
            Update the offline reader
          </button>
        )}
      </section>
      <section className="settings-section">
        <h2>Reading appearance</h2>
        <p className="muted">
          Choose a theme, reading typeface, text size, and paragraph layout.
        </p>
        <div className="settings-shortcuts">
          <Appearance />
          <span>Reading appearance</span>
        </div>
      </section>
      <section className="settings-section">
        <h2>Quick tour</h2>
        <p className="muted">
          Return to the short introduction whenever you need it.
        </p>
        <button className="button" onClick={startTour}>
          Take a quick tour
        </button>
      </section>
      <section className="settings-section">
        <h2>Your data</h2>
        <p className="muted">
          Notes, highlights, bookmarks, and plan progress stay in this browser.
          No account or sync is required.
        </p>
        <a className="button" href="/library">
          Open your library & backups
        </a>
      </section>
    </>
  );
}
