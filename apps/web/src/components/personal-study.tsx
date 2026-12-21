"use client";
import { useState } from "react";
import { Bookmark, Check, Archive } from "lucide-react";
import { annotationKey, annotationScope, type Translation } from "@/lib/model";
import { useRecords } from "@/lib/use-records";
import {
  archiveRecord,
  deleteRecord,
  putRecord,
  saveNote,
  type NoteRecord,
  type BookmarkRecord,
  type HighlightRecord,
} from "@/lib/storage";
import { CollectButton } from "./collections";

export const highlightColors = ["gold", "rose", "sage", "blue"] as const;
export type HighlightColor = (typeof highlightColors)[number];
/** Sets or clears the whole-verse highlight; shared by Notes and the verse toolbar. */
export async function setVerseHighlight(
  {
    book,
    chapter,
    verse,
    scope,
    anchor,
  }: {
    book: string;
    chapter: number;
    verse: number;
    scope?: Translation;
    anchor?: string;
  },
  color: HighlightColor | null,
) {
  const id = `highlight:${annotationKey(book, chapter, verse, scope, anchor)}`;
  if (!color) return deleteRecord(id);
  return putRecord({
    id,
    type: "highlight",
    book,
    chapter,
    verse,
    ...(scope ? { translation: scope } : {}),
    ...(anchor ? { anchor } : {}),
    color,
    modifiedAt: new Date().toISOString(),
  });
}
export function BookmarkButton({
  book,
  chapter,
  translation,
  verse,
  anchor,
  label,
}: {
  book: string;
  chapter: number;
  translation: Translation;
  verse?: number;
  anchor?: string;
  label?: string;
}) {
  const { records, error } = useRecords<BookmarkRecord>("bookmark"),
    [message, setMessage] = useState("");
  const id = `bookmark:${translation}:${book}.${chapter}${verse ? `.${anchor ?? verse}` : ""}`,
    active = records.some((record) => record.id === id);
  const removeLabel = verse
    ? "Remove verse bookmark"
    : "Remove chapter bookmark";
  return (
    <>
      <button
        type="button"
        className={`${label ? "reader-menu-action" : "icon-button"} ${active ? "is-active" : ""}`}
        aria-label={
          active
            ? removeLabel
            : (label ?? `Add ${verse ? "verse" : "chapter"} bookmark`)
        }
        title={active ? "Bookmarked" : "Bookmark"}
        aria-pressed={active}
        disabled={!!error}
        onClick={async () => {
          try {
            if (active) await deleteRecord(id);
            else
              await putRecord({
                id,
                type: "bookmark",
                book,
                chapter,
                ...(verse ? { verse } : {}),
                ...(anchor ? { anchor } : {}),
                translation,
                modifiedAt: new Date().toISOString(),
              });
            setMessage("");
          } catch {
            setMessage("The bookmark couldn’t be saved.");
          }
        }}
      >
        <Bookmark size={19} fill={active ? "currentColor" : "none"} />
        {label && (active ? removeLabel : label)}
      </button>
      {(message || error) && (
        <span className={label ? "form-message" : "sr-only"} role="status">
          {message || error}
        </span>
      )}
    </>
  );
}
function NoteForm({
  initial,
  book,
  chapter,
  verse,
  onSaved,
  translation,
  anchor,
}: {
  initial?: NoteRecord;
  book: string;
  chapter: number;
  verse: number;
  translation?: Translation;
  anchor?: string;
  onSaved: (id: string, message: string) => void;
}) {
  const draftKey = `scholion.draft.${annotationKey(book, chapter, verse, translation, anchor)}.${initial?.id ?? "new"}`;
  const [text, setText] = useState(() => {
      try {
        return localStorage.getItem(draftKey) ?? initial?.text ?? "";
      } catch {
        return initial?.text ?? "";
      }
    }),
    [expectedAt, setExpectedAt] = useState(initial?.modifiedAt),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="passage-note-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!text.trim()) {
          setMessage("Write a note before saving.");
          return;
        }
        setBusy(true);
        try {
          const saved = await saveNote(
            {
              id: initial?.id ?? `note:${crypto.randomUUID()}`,
              type: "note",
              book,
              chapter,
              verse,
              ...(translation ? { translation } : {}),
              ...(anchor ? { anchor } : {}),
              text,
              modifiedAt: new Date().toISOString(),
            },
            expectedAt,
          );
          setExpectedAt(saved.modifiedAt);
          try {
            localStorage.removeItem(draftKey);
          } catch {
            /* The note is already committed to IndexedDB. */
          }
          onSaved(
            saved.id,
            saved.id !== initial?.id && initial
              ? "Saved as another note to preserve the other edit."
              : "Note saved in this browser.",
          );
        } catch {
          setMessage(
            "The note couldn’t be saved. Keep this tab open and copy your draft before leaving.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field-label" htmlFor="passage-note">
        Note
      </label>
      <textarea
        id="passage-note"
        className="note-field"
        rows={6}
        maxLength={100000}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          try {
            localStorage.setItem(draftKey, event.target.value);
          } catch {
            /* The editor retains the draft until Save is used. */
          }
        }}
        placeholder="A thought, a question, a connection…"
      />
      <div className="note-form-footer">
        <button className="button primary" disabled={busy}>
          {busy ? "Saving…" : "Save note"}
        </button>
        {initial && (
          <span className="note-form-tools">
            <CollectButton
              item={{
                kind: "note",
                noteId: initial.id,
                book,
                chapter,
                verse,
                ...(translation ? { translation } : {}),
                ...(anchor ? { anchor } : {}),
              }}
            />
            <button
              type="button"
              className="icon-button"
              aria-label="Archive this note"
              title="Archive note"
              onClick={async () => {
                try {
                  await archiveRecord(initial.id, true);
                  onSaved("new", "Note moved to the archive.");
                } catch {
                  setMessage("The note couldn’t be archived.");
                }
              }}
            >
              <Archive size={18} />
            </button>
          </span>
        )}
      </div>
      <p className="form-message" role="status">
        {message}
      </p>
    </form>
  );
}
export function PassageNotes({
  book,
  chapter,
  verse,
  translation,
  anchor,
}: {
  book: string;
  chapter: number;
  verse: number;
  translation: Translation;
  anchor?: string;
}) {
  const scope = annotationScope(translation, book);
  const notes = useRecords<NoteRecord>("note"),
    highlights = useRecords<HighlightRecord>("highlight"),
    [selectedId, setSelectedId] = useState<string | undefined>(),
    [message, setMessage] = useState("");
  const matching = notes.records
    .filter(
      (note) =>
        note.book === book &&
        note.chapter === chapter &&
        note.verse === verse &&
        note.translation === scope &&
        (note.anchor ?? String(note.verse)) === (anchor ?? String(verse)),
    )
    .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
  const selected =
    selectedId === "new"
      ? undefined
      : (matching.find((note) => note.id === selectedId) ??
        (selectedId ? undefined : matching[0]));
  const highlightId = `highlight:${annotationKey(book, chapter, verse, scope, anchor)}`,
    color = highlights.records.find(
      (record) => record.id === highlightId,
    )?.color;
  const verseActions = (
    <div className="personal-study-actions">
      <fieldset className="highlight-choices">
        <legend>Highlight the verse</legend>
        {highlightColors.map((value) => (
          <button
            className="highlight-choice"
            type="button"
            key={value}
            data-color={value}
            aria-label={`${value} highlight`}
            aria-pressed={color === value}
            onClick={async () => {
              try {
                await setVerseHighlight(
                  { book, chapter, verse, scope, anchor },
                  value,
                );
                setMessage("");
              } catch {
                setMessage("The highlight couldn’t be saved.");
              }
            }}
          >
            {color === value && <Check size={17} />}
          </button>
        ))}
        {color && (
          <button
            className="text-link"
            onClick={async () => {
              try {
                await setVerseHighlight(
                  { book, chapter, verse, scope, anchor },
                  null,
                );
              } catch {
                setMessage("The highlight couldn’t be removed.");
              }
            }}
          >
            Clear
          </button>
        )}
      </fieldset>
      <BookmarkButton
        book={book}
        chapter={chapter}
        verse={verse}
        translation={translation}
        anchor={anchor}
      />
    </div>
  );
  return (
    <>
      <p role="status" className="form-message">
        {message || notes.error || highlights.error}
      </p>
      {!notes.loaded ? (
        <p role="status" className="muted">
          Opening your notes…
        </p>
      ) : notes.error ? null : (
        <>
          {matching.length > 0 && (
            <>
              <label className="field-label" htmlFor="choose-note">
                Notes on this verse
              </label>
              <select
                id="choose-note"
                value={selected?.id ?? "new"}
                onChange={(event) => setSelectedId(event.target.value)}
              >
                <option value="new">New note</option>
                {matching.map((note, index) => (
                  <option key={note.id} value={note.id}>
                    {index + 1}. {note.text.slice(0, 45)}
                  </option>
                ))}
              </select>
            </>
          )}
          <NoteForm
            key={selected?.id ?? "new"}
            initial={selected}
            book={book}
            chapter={chapter}
            verse={verse}
            translation={scope}
            anchor={anchor}
            onSaved={(id, status) => {
              setSelectedId(id);
              setMessage(status);
            }}
          />
        </>
      )}
      {verseActions}
      <p className="source-credit">
        Kept in this browser. Export a backup from{" "}
        <a href="/library">your library</a>.
      </p>
    </>
  );
}
