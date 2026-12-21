"use client";
import { useRef, useState } from "react";
import { Download, Upload, Archive, RotateCcw } from "lucide-react";
import { useRecords } from "@/lib/use-records";
import { useUrlParameter } from "@/lib/use-url-parameter";
import { archiveRecord, type StudyRecord } from "@/lib/storage";
import {
  exportBackup,
  importBackup,
  parseBackup,
  MAX_BACKUP_BYTES,
  type Backup,
} from "@/lib/backup";
import { chapterHref, findBook } from "@/lib/model";
import { AppLink } from "./app-link";
import { CollectionCard, NewCollection } from "./collections";

export function Library() {
  const collectionId = useUrlParameter("collection");
  const { records, error, loaded } = useRecords<StudyRecord>("all", true),
    [chosenFilter, setFilter] = useState<string>(),
    [chosenArchive, setShowArchived] = useState<boolean>(),
    [message, setMessage] = useState(""),
    [pending, setPending] = useState<Backup | null>(null),
    [busy, setBusy] = useState(false),
    file = useRef<HTMLInputElement>(null);
  const selected = records.find(
    (record) => record.type === "collection" && record.id === collectionId,
  );
  const filter = chosenFilter ?? (collectionId ? "collection" : "all");
  const showArchived = chosenArchive ?? Boolean(selected?.archived);
  const shown = records
    .filter(
      (record) =>
        Boolean(record.archived) === showArchived &&
        (filter === "all" || record.type === filter),
    )
    .sort(
      (a, b) =>
        Number(b === selected) - Number(a === selected) ||
        b.modifiedAt.localeCompare(a.modifiedAt),
    );
  async function download(format: "json" | "markdown") {
    try {
      const text = await exportBackup(format),
        blob = new Blob([text], {
          type:
            format === "json"
              ? "application/json"
              : "text/markdown;charset=utf-8",
        }),
        url = URL.createObjectURL(blob),
        anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `scholion-study-${new Date().toISOString().slice(0, 10)}.${format === "json" ? "json" : "md"}`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Backup prepared. Both formats can be imported again.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "The backup couldn’t be created.",
      );
    }
  }
  return (
    <>
      <details className="library-backups">
        <summary>Backups & import</summary>
        <div className="library-actions">
          <button
            className="button"
            onClick={() => download("json")}
            disabled={!loaded || !!error}
          >
            <Download size={17} />
            Export JSON
          </button>
          <button
            className="button"
            onClick={() => download("markdown")}
            disabled={!loaded || !!error}
          >
            <Download size={17} />
            Export Markdown
          </button>
          <button className="button" onClick={() => file.current?.click()}>
            <Upload size={17} />
            Import a backup
          </button>
          <input
            ref={file}
            className="sr-only"
            type="file"
            accept=".json,.md,application/json,text/markdown"
            aria-label="Choose a Scholion backup"
            onChange={async (event) => {
              const selected = event.target.files?.[0];
              if (!selected) return;
              setMessage("");
              try {
                if (selected.size > MAX_BACKUP_BYTES)
                  throw new Error("Choose a backup under 25 MB.");
                setPending(parseBackup(await selected.text()));
              } catch (error) {
                setPending(null);
                setMessage(
                  error instanceof Error
                    ? error.message
                    : "The backup couldn’t be read.",
                );
              }
              event.target.value = "";
            }}
          />
        </div>
        <p className="source-credit">
          Backups include your notes, bookmarks, highlights, collections,
          archived items, and plan progress. Keep a copy somewhere you control.
        </p>
        {pending && (
          <section className="import-preview">
            <p className="eyebrow">Check the backup</p>
            <h2>{pending.records.length} saved items</h2>
            <p className="muted">
              Exported {new Date(pending.exportedAt).toLocaleDateString()}.
              Import merges plan progress and collection items, preserves
              current highlights and bookmarks, and keeps conflicting notes or
              plans as separate copies.
            </p>
            <div className="hero-actions">
              <button
                className="button primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const result = await importBackup(pending);
                    setPending(null);
                    setMessage(
                      `Imported ${result.added} new items; merged ${result.merged} plans or collections; preserved ${result.copies} separate copies; kept ${result.kept} existing items.`,
                    );
                  } catch {
                    setMessage(
                      "The import failed. Your existing library is unchanged.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Import backup
              </button>
              <button
                className="button"
                disabled={busy}
                onClick={() => setPending(null)}
              >
                Cancel
              </button>
            </div>
          </section>
        )}
      </details>
      {(message || error) && (
        <p className="form-message" role="status">
          {message || error}
        </p>
      )}
      <div className="library-filters">
        <div className="library-type-filters">
          {[
            ["all", "Everything"],
            ["note", "Notes"],
            ["highlight", "Highlights"],
            ["bookmark", "Bookmarks"],
            ["plan", "Plans"],
            ["collection", "Collections"],
          ].map(([type, label]) => (
            <button
              className="button"
              aria-pressed={filter === type}
              key={type}
              onClick={() => setFilter(type)}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          className="button quiet"
          aria-pressed={showArchived}
          onClick={() => setShowArchived(!showArchived)}
        >
          <Archive size={17} />
          {showArchived ? "Show current items" : "Archive"}
        </button>
      </div>
      {filter === "collection" && !showArchived && loaded && !error && (
        <NewCollection onMessage={setMessage} />
      )}
      {filter === "collection" &&
        collectionId &&
        loaded &&
        !error &&
        !selected && (
          <p role="status" className="form-message">
            This collection is no longer available in this browser.
          </p>
        )}
      {!loaded ? (
        <p className="muted" role="status">
          Opening your library…
        </p>
      ) : !shown.length ? (
        <section className="empty-state">
          <h2>
            {showArchived
              ? "No archived items"
              : filter === "all"
                ? "Your library is empty"
                : `No ${filter === "note" ? "notes" : filter === "highlight" ? "highlights" : filter === "bookmark" ? "bookmarks" : filter === "collection" ? "collections" : "plans"} yet`}
          </h2>
          <p className="muted">
            {showArchived
              ? "Archived notes, plans and collections appear here. They stay in your backups and can be restored."
              : filter === "collection"
                ? "Name a collection above, or select a verse number in the reader and choose Save, then Add to collection."
                : "Save a verse, highlight a line, or keep a note beside the passage. Your study will be here when you return."}
          </p>
          <AppLink
            className="button primary"
            href={filter === "plan" ? "/plans" : "/bible/bsb/john/1"}
          >
            {filter === "plan" ? "Browse reading plans" : "Open the Bible"}
          </AppLink>
        </section>
      ) : (
        <div className="library-list">
          {shown.map((record) => {
            if (record.type === "collection")
              return (
                <CollectionCard
                  key={record.id}
                  collection={record}
                  archived={showArchived}
                  selected={record === selected}
                  onMessage={setMessage}
                />
              );
            const title =
              record.type === "plan"
                ? record.spec.name
                : `${findBook(record.book)?.name} ${record.chapter}${record.verse ? `:${record.anchor ?? record.verse}` : ""}${record.translation ? ` · ${record.translation.toUpperCase()}` : ""}`;
            const href =
              record.type === "plan"
                ? `/plans?active=${encodeURIComponent(record.id)}#your-plans`
                : record.type === "note"
                  ? `${chapterHref(record.book, record.chapter, record.translation ?? "bsb")}#notes-${record.anchor ?? record.verse}`
                  : chapterHref(
                      record.book,
                      record.chapter,
                      record.translation ?? "bsb",
                      record.anchor ?? record.verse,
                    );
            return (
              <article className="library-item" key={record.id}>
                <div>
                  <p className="eyebrow">
                    {record.type}
                    {record.id.includes(":import-") ||
                    record.id.includes(":copy-")
                      ? " · preserved copy"
                      : ""}
                  </p>
                  <AppLink href={href}>
                    <h3>{title}</h3>
                  </AppLink>
                  {record.type === "note" ? (
                    <p className="library-note">{record.text}</p>
                  ) : record.type === "plan" ? (
                    <p className="muted">
                      {record.completed.length} of {record.days.length} readings
                      complete
                    </p>
                  ) : record.type === "highlight" ? (
                    <span className="highlight-label" data-color={record.color}>
                      {record.color}
                    </span>
                  ) : (
                    <p className="muted">{record.translation.toUpperCase()}</p>
                  )}
                  <small className="muted">
                    {new Date(record.modifiedAt).toLocaleDateString()}
                  </small>
                </div>
                <button
                  className="icon-button"
                  aria-label={`${showArchived ? "Restore" : "Archive"} ${title}`}
                  title={showArchived ? "Restore" : "Archive"}
                  onClick={async () => {
                    try {
                      await archiveRecord(record.id, !showArchived);
                      setMessage(
                        showArchived
                          ? "Item restored."
                          : "Item moved to the archive.",
                      );
                    } catch {
                      setMessage("The item couldn’t be updated.");
                    }
                  }}
                >
                  {showArchived ? (
                    <RotateCcw size={18} />
                  ) : (
                    <Archive size={18} />
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
